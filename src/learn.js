// ---------- Translate card text into rules ----------
// Uses the same shorthand as the database. Whatever isn't understood appears at the right moment as a prompt with the original text.
const LK={flying:'F',reach:'R',trample:'T',haste:'H',vigilance:'V',deathtouch:'D',lifelink:'L','first strike':'1','double strike':'2',indestructible:'I',hexproof:'X',shroud:'X',menace:'M',flash:'f',defender:'d',ward:'W',undying:'u',persist:'p',myriad:'&',fear:'i',infect:'n',wither:'o',intimidate:'i',delve:'v',improvise:'%',convoke:'$',swampwalk:'s',islandwalk:'w',forestwalk:'K',mountainwalk:'Q',plainswalk:'P',shadow:'5',horsemanship:'6',flanking:'h'};
const LNULL=/^(partner( with .+)?|partner—.+|choose a background|changeling|devoid|companion.*|friends forever|doctor's companion|split second|ascend|devoid|banding|start your engines!|read ahead|protection from .+)$/i;
const LN={a:'1',an:'1',one:'1',two:'2',three:'3',four:'4',five:'5',six:'6',seven:'7',eight:'8',nine:'9',ten:'10',twelve:'12',thirteen:'13',twenty:'20',eleven:'11',fifteen:'15',thirty:'30',forty:'40',fifty:'50',x:'x','that many':'@','that much':'@'};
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
  else if(q=lnp(w)){if(!/c/.test(q.ts)&&(k==='loy'?!/p/.test(q.ts)||q.who==='O':k!=='p1'||!/target/.test(w)||q.who==='O'||/[/,]/.test(q.flt)))return null;flt=q.flt==='Creature'?'':q.flt;if(/target/.test(w))W='T';else if(/^each /.test(w))W=q.who==='Y'?q.other?'O':'A':q.who==='O'?'Q':null;if(W==='T'&&/^up to (two|three)/.test(w))mx=ln(w.match(/^up to (two|three)/)[1])}
  if(!W)return null;const neg=k==='m1';if(k==='p1'||neg){if(neg&&!/^\d+$|^x$/.test(n))return null;if(q?.ts&&W==='T'&&!/c/.test(q.ts)&&q.who==='A')return[`P,${n},T,${flt},,,A`];return['P,'+(neg?'-':'')+n+','+W+(flt||mx?','+flt:'')+(mx?','+mx:'')]}
  if(k==='loy'){if(!/\bPlaneswalker\b/.test(flt)||!'AOT'.includes(W)||mx||/[/,]/.test(flt))return null}else if((W==='S'||W==='I')&&!CTG.test(k)){X&&(X.qn=k);return['qc,'+n]}if(mx)return null;return[`ct,${k},${n},${W}${flt?','+flt:''}`]}
const flickOne=(flt,s)=>`e,1,,${flt||'Permanent'}${/under your control/i.test(s)?',,y':''}`; // the text says whose control the card returns under
// "a card named X (or Y)" stands as "a namedspecKEY card" in the text, the filter itself is kept with the quotations (QSPEC)
function lnamed(s){
  const m=s.trim().toLowerCase().match(/^(?:an? )?(?:(.+?)(?: card)? or (?:an? )?)?(?:(\w+) )?namedspec([a-z]+)(?: card)?(?: or (?:an? )?(.+?)(?: cards?)?)?$/);
  if(!m)return null;
  const z=quoteSpec('tokspec'+m[3]),W=[m[1],m[4]],K=m[2]&&lnp(m[2]+' card');
  if(!z||m[2]&&(!K||/[/!:;,]/.test(K.flt)))return null;
  const F=z.split('/').map(x=>(K?.flt?K.flt+'.':'')+x);
  for(const w of W)if(w){const q=lnp(w+' card');if(!q||q.who!=='A'||/[!:;,]/.test(q.flt))return null;F.push(q.flt)}
  return{flt:F.join('/'),who:'A',ts:'card',other:0};
}
function namedCards(o){
  return o.replace(/\bcard named ((?:(?!, reveal|, put|, exile|\. | and put| or (?:an?|[A-Z~])).)+?)(?: or ([A-Z~](?:(?!, reveal|, put|, exile|\. | and put).)+?))?(?=, reveal|, put|, exile| and put| or an? )/g,(w,a,b)=>'namedspec'+quoteKey([a,b].filter(Boolean).map(x=>x==='~'?'namedSelf':'nm_'+encodeURIComponent(x).replace(/[.!*~()]/g,y=>'%'+y.charCodeAt(0).toString(16).toUpperCase())).join('/'))+' card');
}
// "Search your library and/or graveyard for A, reveal it, and put it into your hand. If you search your library this way, shuffle."
let LXC=false; // the X of a condition is the one that was paid
function bothZones(o){
  return o.replace(/\b((?:[Yy]ou may )?[Ss]earch )your library and\/or graveyard for ([^.]+?)(?:, reveal it,?)?(?:,? and|, then|,)? put it (into your hand|onto the battlefield)\. If you search(?:ed)? your library this way, shuffle(?: it)?(?=\.)/g,(w,s,a,to)=>s+'both zones for '+a+' '+(/hand/.test(to)?'to hand':'to play'));
}
function lnp(s){
  if(/\bnamedspec/i.test(s))return lnamed(s);
  /* "a basic Plains, Swamp, or Forest card": every one of the types is basic */if(/^(?:an? |up to \w+ )?basic (?:plains|island|swamp|mountain|forest)(?:,? (?:(?:and\/)?or )?(?:plains|island|swamp|mountain|forest))+ cards?$/i.test(s)){const q=lnp(s.replace(/\bbasic /i,''));if(q)q.flt=q.flt.split('/').map(x=>'Basic.'+x).join('/');return q}
  let c0=s.match(/^(.*?) with (?:a|one or more) (?:(\+1\/\+1|[−-]1\/[−-]1) )?counters? on (?:it|them)$/i);if(c0){const q=lnp(c0[1]);if(!q)return null;const f=c0[2]?c0[2][0]==='+'?'p1c':'m1c':'ctr';return{...q,flt:q.flt.split('/').map(x=>(x?x+'.':'')+f).join('/')}}
  let t=s.toLowerCase().trim().replace(/^(target|a|an|each|all|up to (?:one|two|three|x)(?: other)?(?: target)?|any number of|one or more|any|the) /,'').replace(/^target /,''),who='A',other=0,m,ad=[];
  t=t.replace(/\b(non-?\w+), (?=non-?\w+)/g,'$1 ');t=t.replace(/^([a-z ]+?) (you control|your opponents control|an opponent controls|you don't control) (with(?:out)? [^,]+|that (?:was dealt|dealt) damage this turn|that attacked this turn)$/,'$1 $3 $2');
  t=t.replace(/^(tapped|untapped|nontoken|attacking) ([a-z]+) and\/or ([a-z]+)\b/,'$1 $2 and/or $1 $3'); // "tapped artifacts and/or creatures": both tapped
  if(/^(other|another) /.test(t)){other=1;t=t.replace(/^(other|another) (target )?/,'')}
  if(/ of the chosen type$/.test(t)){ad.push('@');t=t.replace(/ of the chosen type$/,'')}
  t=t.replace(/ (?:that )?(you control|you own|an opponent controls|your opponents control|you don't control|you don’t control|defending player controls|that player controls|on the battlefield)$/,(_,w)=>{who=/^you (control|own)/.test(w)?'Y':/on the/.test(w)?'A':'O';return''});
  if(m=t.match(/ with (power|mana value|toughness) (\d+) or (less|greater)$/)){if(m[1]==='toughness')ad.push(m[3]==='less'?'tq'+(+m[2]+1):'tg'+m[2]);else if(m[1]==='power')ad.push(m[3]==='less'?'pl'+(+m[2]+1):'pw'+m[2]);else ad.push(m[3]==='less'?'lt'+(+m[2]+1):'mv'+m[2]);t=t.slice(0,m.index)}
  /* X from the spell or ability ("with mana value X", "with power X or less"): the engine fills in X (dynF) */if(m=t.match(/ with (power|mana value) [xX]( or (less|greater))?$/)){const P=m[1]==='power';ad.push(m[3]==='less'?(P?'pl':'lt')+'#x+1':m[3]==='greater'?(P?'pw':'mv')+'#x':P?null:'eq#x');if(ad.includes(null))return null;t=t.slice(0,m.index)}else if(m=t.match(/ with mana value (\d+)$/)){ad.push('eq'+m[1]);t=t.slice(0,m.index)}
  if(m=t.match(/ that was dealt damage this turn$/)){ad.push('dmgd');t=t.slice(0,m.index)}if(m=t.match(/ that attacked this turn$/)){ad.push('atkd');t=t.slice(0,m.index)}
  if(m=t.match(/ with(out)? flying$/)){ad.push(m[1]?'nofly':'fly');t=t.slice(0,m.index)}if(m=t.match(/ with(out)? (haste|deathtouch|lifelink|trample|menace|defender|vigilance|reach|first strike|double strike)$/)){ad.push((m[1]?'nkw':'kw')+LK[m[2]]);t=t.slice(0,m.index)}
  if(/ (with|that|from|named|of|if|whose|among|other than) /.test(' '+t+' '))return null;
  t=t.replace(/ (cards?|spells?)$/,'').replace(/^(cards?|spells?)$/,'permanent');
  const parts=t.split(/,? (?:and\/or|or|and) |, /),out=[],ts=new Set();let pre=[];
  for(let i=0;i<parts.length;i++){const ws=parts[i].trim().split(' ');let mods=[],noun=0,tk=null;
    for(const w0 of ws){const w=w0.replace(/^non-/,'non');let x;
      if(/^permanents?$/.test(w)){noun=1;tk='caepl'}
      else if(w==='tokens'||w==='token'){mods.push('token');noun=1}
      else if(w==='nontoken')mods.push('nontoken');else if(w==='goaded')mods.push('goaded');else if(w==='face-down')mods.push('faceDown');else if(w==='commander')mods.push('cmd');
      else if(/^(attacking|tapped|untapped|blocking|unblocked|blocked|chosen|chosentype|enchanted|equipped|modified|historic)$/.test(w)){if(w==='unblocked')mods.push('ubk');else if(w==='blocked')mods.push('bkd');else if(w==='attacking')mods.push('atkr');else if(w==='blocking')mods.push('blkr');else if(w==='tapped')mods.push('tapped');else if(w==='untapped')mods.push('untapped');else if(w==='modified')mods.push('mod');else if(w==='chosentype')mods.push('@');else if(w==='historic')mods.push('hist');else return null}
      else if(w==='multicolored')mods.push('multi');else if(w==='monocolored')mods.push('mono');
      else if(lcol[w])mods.push(lcol[w]);
      else if(/^non/.test(w)&&(x=lcol[w.slice(3)]||sing(w.slice(3))))mods.push('non'+x);
      else if(w==='legendary')mods.push('Legendary');else if(w==='basic')mods.push('Basic');
      else if(x=sing(w)){mods.push(x);noun=1;tk={Creature:'c',Artifact:'a',Enchantment:'e',Planeswalker:'p',Land:'l'}[x]||(/^(Plains|Island|Swamp|Mountain|Forest)$/.test(x)?'l':/^(Equipment|Vehicle|Treasure|Food|Clue|Blood)$/.test(x)?'a':/^Aura$/.test(x)?'e':'c')}
      else return null}
    if(!noun&&i<parts.length-1&&mods.length){pre.push(mods);continue}
    if(!noun&&!mods.length)return null;
    /* "goaded attacking or blocking creature": what stands before "attacking" qualifies both */if(pre.length===1&&pre[0].length>1&&pre[0].at(-1)==='atkr'&&mods[0]==='blkr')mods.unshift(...pre[0].slice(0,-1));
    let k=tk||'caepl';if(mods.includes('nonLand'))k=k.replace('l','');if(mods.includes('nonCreature'))k=k.replace('c','');
    for(const p of[...pre,mods]){const q=p===mods?mods:[...p,...mods.filter(x=>!lcol[x.toLowerCase()]&&!/^(atkr|blkr|ubk|bkd|tapped)$/.test(x)&&!(x==='Artifact'&&mods.includes('Creature')&&p.every(y=>lcol[y.toLowerCase()])&&!mods.some(y=>lcol[y.toLowerCase()])))]; /* "black or artifact creature" *//* "artifact, enchantment, or creature with flying": flying, keywords, power and toughness qualify only the creature */out.push([...new Set(q),...ad.filter(x=>!(parts.length>1&&(tk!=='c'||q.includes('Battle'))&&/^(?:fly|nofly|n?kw.|pw|pl|tg|tq)/.test(x)))].join('.'))}pre=[];for(const x of k)ts.add(x)}
  if(!out.length)return null;
  return{flt:out.includes('')?'':[...new Set(out)].join('/'),ts:[...ts].join(''),who,other}}
const lkw=s=>{let o='';for(const k of s.toLowerCase().split(/,? and |, /)){const c=LK[k.trim().replace(/ until end of turn$/,'')]||(k.trim()==='attacks each combat'?'A':null);if(!c)return null;o+=c}return o};
// amount: "X, where X is …", "for each …", "equal to …"
// amounts for "its power is equal to …" and "gets +X/+X, where X is …" that lcount doesn't know (request 310)
function lsize(s,name){
  let m;s=s.trim();if(s==='the number of permanent cards in your graveyard')return'gperm';if(!/\bother\b/.test(s)||/^the number of other/.test(s)){const x=lcount(s);if(x)return x}
  const flt=w=>{w=w.replace(/s$/,'').replace(/^(non)?creature/,'$1creature');const q=lnp(w)||lnp(w+'s');return q&&!q.other&&q.who!=='O'&&q.who!=='Y'&&!/[!:;#,+*]/.test(q.flt||'')?q.flt||'perm':null},pre=(k,w)=>{const f=flt(w);return f?k+f:null};
  if(m=s.match(/^the number of card types among (?:all )?cards in (all graveyards|your graveyard)$/))return m[1]==='all graveyards'?'typesAll':'typesMine';
  if(m=s.match(/^the number of (creatures|permanents) you control that are ([A-Z][a-z]+?)s? and\/or (?:([A-Z][a-z]+?)s?|enchantments)$/))return'n'+[m[2],m[3]||'Enchantment'].map(t=>(t==='Fungi'?'Fungus':t)+(m[1]==='creatures'?'.Creature':'')).join('/');
  if(s==='the number of cards you own in exile')return'exMine';
  if(s==='your life total')return'lifeTotal';
  if(s==="the amount of life you've lost this turn")return'lostMine';
  if(s==="the number of turns you've taken this game")return'myTurns';
  if(s==='half the highest life total among your opponents, rounded up')return'foeLifeMax+1*.5';
  if(m=s.match(/^(\d+) minus the highest life total among players$/))return'rest!'+m[1]+'!lifeMax';
  if(s==='the number of cards in the hand of the opponent with the most cards in hand')return'mho';
  if(s==='the greatest mana value among your commanders')return'cmdMVany';
  if(m=s.match(/^the (?:highest|greatest) mana value among cards in your graveyard$/))return'gyHi.Card';
  if(m=s.match(/^the (?:highest|greatest) mana value among (other )?([a-z ]+?) you control$/))return pre(m[1]?'hx.':'h',m[2]);
  if(m=s.match(/^the greatest power among creature cards in (your graveyard|all graveyards)$/))return(m[1][0]==='y'?'gyPw':'allPw')+'.Creature';
  if(m=s.match(/^the total mana value of other ([a-z ]+?) you control$/))return pre('Mx.',m[1]);
  if(m=s.match(/^the number of \+1\/\+1 counters on ([a-z ]+?) you control$/))return pre('p1on.',m[1]);
  if(m=s.match(/^the number of ([a-z]+) counters on (?:it|~)$/))return'c:'+m[1];
  if(m=s.match(/^the number of (white|blue|black|red|green) mana symbols in the mana costs of cards in your graveyard$/))return'gsym.'+{white:'W',blue:'U',black:'B',red:'R',green:'G'}[m[1]];
  if(s==='the number of creatures named ~ on the battlefield'&&name&&!/[!:;#,+*./@]/.test(name))return'aCreature.nm_'+name;
  return null;
}
function lcount(s){s=s.toLowerCase().trim().replace(/[.]$/,'');let m;if(/^the (?:highest|greatest) life total among (?:all )?players$/.test(s))return'lifeMax';if(/^the lowest life total among (?:all )?players$/.test(s))return'lifeMin';if(s==='your speed')return'speed';if(m=s.match(/^(one|two|three|four|five) plus (the number of [^+]+)$/)){const x=/ plus /.test(m[2])?null:lcount(m[2]);return x&&/^[ngh][A-Z]\w*$/.test(x)?x+'+'+{one:1,two:2,three:3,four:4,five:5}[m[1]]:null}
  /* "the number of A plus the number of B" (request 172): sum!A!B */if((m=s.match(/^((?:the number of|your life total) ?.*?) plus (the number of .+)$/))&&!/ plus /.test(m[2])){const x=lcount(m[1]),y=lcount(m[2]);return x&&y&&!/[!*+]|^(?:t[pmt]|T[pmt]|@)$/.test(x+y)&&!/^(?:t[pmt]|T[pmt]|@)$/.test(x)&&!/^(?:t[pmt]|T[pmt]|@)$/.test(y)?'sum!'+x+'!'+y:null}
  // lane: white-blue creatures
  // lane: black-red creatures
  // lane: green, multicolor and colorless creatures
  // lane: white, blue and black spells
  // lane: red, green and multicolor spells
  // lane: other permanents
  /* engine counts (Card-learning-engine.md, request 21): domain, colors of mana spent */if(/^(?:the number of )?basic land types? among lands you control$/.test(s))return'domain';if(/^(?:the number of )?colors? of mana spent to cast (?:it|~|this spell|this creature)$/.test(s))return'spentColors';
  /* request 212 */{const w=s.replace(/^the number of /,''),flt=(x,pre)=>{const q=lnp(x);return q&&!q.other&&q.flt&&!/[!:;#,+*]/.test(q.flt)?pre+q.flt:null};
    if(/^creatures? that attacked this turn$/.test(w))return'attackedAll';if(/^creatures? you attacked with this turn$/.test(w))return'attackedMine';
    if(/^opponents? you're attacking$/.test(w))return'mel';if(/^spells? your opponents have cast this turn$/.test(w))return'foeSpells';
    if(/^opponents? who was dealt damage this turn$/.test(w))return'foesHurt';if(/^permanents? sacrificed this turn$/.test(w))return'sacAll';
    if(m=w.match(/^(?:an? )?([a-z]+?)s? you(?:'ve)? sacrificed this turn$/)){const q=lnp(m[1]);return q&&/^[A-Z][a-z]+$/.test(q.flt||'Permanent')?'sacMine.'+(q.flt||'Permanent'):null}
    if(/^cards? you've cycled or discarded this turn$/.test(w))return'discardedTurn';
    if(m=w.match(/^the greatest number of (.+?) an opponent controls$/))return flt(m[1],'oMax.');
    if((m=w.match(/^(.+?) you control and each (.+? cards?) in your (graveyard|hand)$/))){const A=flt(m[1],'n'),B=flt(m[2],m[3]==='hand'?'hnd.':'g');return A&&B?`sum!${A}!${B.replace(/\.Card\b/g,'')}`:null}
    if(m=w.match(/^(.+? cards?) you own in exile and in your graveyard$/)){const B=flt(m[1],'gx.');return B&&B.replace(/\.Card\b/g,'')}
    if(m=w.match(/^the total power of creatures you control with (.+)$/)){const q=lnp('creatures with '+m[1]+' you control');return q&&q.who==='Y'&&!q.other&&!/[!:;#,]/.test(q.flt)?'P.'+q.flt:null}
  }
  /* request 218 */{const w=s.replace(/^the number of /,''),flt=(x,pre)=>{const q=lnp(x);return q&&!q.other&&q.flt&&q.who==='A'&&!/[!:;#,+*]/.test(q.flt)?pre+q.flt.replace(/\.Card\b/g,''):null},C={white:'W',blue:'U',black:'B',red:'R',green:'G'};
    if(/^cards in target player's hand$/.test(w))return'targetHand';
    if(m=w.match(/^(white|blue|black|red|green) mana symbols? in the mana costs of permanents you control$/))return'v'+C[m[1]];
    if(m=w.match(/^(.+? )?cards? in (event|defending) player's graveyard$/))return m[1]?flt(m[1]+'card',(m[2]==='event'?'evg.':'dfg.')):m[2]==='event'?'evg.Card':'dfg.Card';
    if(m=w.match(/^(.+?) target player controls$/))return flt(m[1],'tn.');
    if(m=w.match(/^(?:of )?your opponents with (two|three|four|five|six|seven) or more cards in hand$/))return'foesHand.'+lnw(m[1]);
    if(/^nontoken creatures? (?:put into your graveyard from the battlefield|that died under your control) this turn$/.test(w))return'diedMineNt';
    if(/^nontoken creatures? that died this turn$/.test(w))return'diedNt';if(/^spells? you've cast this turn$/.test(w))return'spc';
    if(m=w.match(/^the greatest power among (.+?) you control$/))return m[1]==='creatures'?'gp':/^other /.test(m[1])?null:flt(m[1],'gpw.');
    if(m=w.match(/^the greatest power among other creatures you control$/))return'gpo';
    if(/^the milled card's mana value$/.test(w))return'mvMilled';if(/^the discarded card's mana value$/.test(w))return'mvDiscarded';
    if(m=w.match(/^twice (the number of .+)$/)){const k=lcount(m[1]);return k&&/^[A-Za-z.]+$/.test(k)&&k.length>2?k+'*2':null}
  }
  /* request 210 */{const w=s.replace(/^the number of /,'');
    if(/^(?:the|that) result$|^the total of those results$/.test(w))return'roll';if(w==='the other result')return'roll2';if(/^the difference between (?:those|the) results$/.test(w))return'rollDiff';
    if(/^opponents? you(?:'ve)? attacked this turn$/.test(w))return'foesHit';
    if(/^the amount of mana spent to cast (?:it|~|this spell)$/.test(w))return'manaIt';if(/^(?:the amount of )?\{s\} spent to cast (?:it|~|this spell)$/i.test(w))return'spentSnow';
    if(/^the amount of mana spent to cast that spell$/.test(w))return'manaEv';
    if(/^creatures? that died under your control this turn$/.test(w))return'diedMine';if(/^creatures? put into your graveyard from the battlefield this turn$/.test(w))return'toMyGY';
    if(/^cards? you(?:'ve)? discarded this turn$/.test(w))return'discardedTurn';
    if(/^experience counters? you have$/.test(w))return'pex';
    if(m=w.match(/^card types? among cards in (your|all|your opponents'|all graveyards'?) ?graveyards?$/))return{your:'typesMine',all:'typesAll',"your opponents'":'typesOpp'}[m[1]]||null;
    if(/^the (?:greatest )?mana value of a commander you own on the battlefield or in the command zone$/.test(w))return'cmdMV';
    if(/^the greatest mana value among your commanders$/.test(w))return'cmdMVany';
    if(/^creatures? attacking you$/.test(w))return'foesOnMe';
    if(/^(?:the total number of )?cards in all players' hands$/.test(w))return'handsAll';
    if(/^(?:colors? that spell is|of that spell's colors)$/.test(w))return'colsEv';
    if(/^times? you've cast (?:your|a) commander from the command zone this game$/.test(w))return'cct';
    if(/^cards in defending player's hand$/.test(w))return'dfHand';if(/^cards in event player's hand$/.test(w))return'evHand';if(m=w.match(/^cards in event player's hand minus (\d+)$/))return'evHand+-'+m[1];
    if(m=w.match(/^(cards|.+? cards?) in your opponents' graveyards$/)){if(m[1]==='cards')return'ogy.Card';const q=lnp(m[1]);return q&&!q.other&&q.flt&&!/[!:;#,+*]/.test(q.flt)?'ogy.'+q.flt.replace(/\.Card\b/g,''):null}
    if(m=w.match(/^(.+?) (defending|event) player controls$/)){const q=lnp(m[1]);return q&&!q.other&&q.flt&&q.who==='A'&&!/[!:;#,+*]/.test(q.flt)?(m[2]==='event'?'evc.':'dfc.')+q.flt:null}
    if(m=w.match(/^the greatest (toughness|mana value|power) among (.+?) you control$/)){const q=lnp(m[2]+' you control');return q&&!q.other&&q.flt&&!/[!:;#,+*]/.test(q.flt)&&(m[1]==='mana value'||m[1]==='toughness'&&q.ts==='c')?(m[1]==='toughness'?'tgh.':'h')+q.flt:m[1]==='power'&&m[2]==='creatures'?'gp':null}
  }
  /* requests 86, 90 and 74 */
  if(/^(?:the number of )?permanents? you own that your opponents control$/.test(s))return'alent';
  if(/^your life total$/.test(s))return'lifeTotal';
  if(/^(?:the number of )?differently named lands you control$/.test(s))return'landNames';
  if(/^(?:the number of )?colors? among permanents you control$/.test(s))return'colorCount';
  if(/^(?:the number of )?cards in all graveyards$/.test(s))return'allGY';
  if((m=s.match(/^(?:the number of )?(.+? cards?) in all graveyards$/))&&!/named|types?\b|name\b|mana value/.test(m[1])){const q=lnp(m[1]);return q&&!q.other&&q.flt&&!/[!:;#,+*]/.test(q.flt)?'allGY.'+q.flt.replace(/\.Card\b/g,''):null}
  if(m=s.match(/^(?:the number of )?(.+?cards?) revealed this way$/)){const q=lnp(m[1]);return q&&!q.other&&q.flt&&!/[!:;,#+*]/.test(q.flt)?'rv.'+q.flt.replace(/\.Card\b/g,''):null}
  if(LWAY.includes('e')&&/^(?:that excess damage|(?:the )?(?:amount of )?excess damage dealt(?: to (?:that creature|it))? this way)$/.test(s))return'exs'; // requests 350 to 356
  if(LWAY.includes('k')&&(m=s.match(/^(?:the number of )?(.+?) (?:that were )?destroyed this way$/))&&(q=lnp(m[1]))&&!q.other&&q.who!=='O'&&!/[!:;,#+*]/.test(q.flt))return'kl.'+(/^permanents?$/.test(m[1])?'':q.flt);
  if(LVAR&&(m=s.match(/^(?:the number of )?(.+?) (?:sacrificed|discarded|exiled|tapped|returned)(?: to (?:your|their owner's) hand)? this way$/i))&&lvarNoun(m[1]))return'x';
  if(/^(?:the number of )?cards? discarded this way$/.test(s))return'discarded';
  if(LWAY&&(m=s.match(/^(?:the number of )?(.*?)(?:cards? )?(exiled|discarded|milled) this way$/))&&LWAY.includes(m[2][0]==='e'?'x':m[2][0])){ // request 286
    const pre={e:'xl.',d:'dl.',m:'ml.'}[m[2][0]],w=m[1].trim();if(!w)return pre==='ml.'?'ml.Card':pre;
    const q=lnp(w+' card');return q&&!q.other&&q.who==='A'&&q.flt&&!/[!:;#,+*]/.test(q.flt)?pre+q.flt.replace(/\.Card\b/g,''):null}
  if(/^(?:the number of )?(?:creatures?|permanents?|artifacts?|lands?|enchantments?) sacrificed this way$/.test(s))return'sacrificed';
  if(/^(?:the number of )?(?:creatures?|permanents?|artifacts?|lands?|enchantments?) destroyed this way$/.test(s))return'wk';
  if(m=s.match(/^(aura|equipment) attached to (?:it|~)$/))return'a'+m[1][0].toUpperCase()+m[1].slice(1)+'.Attached';
  if(m=s.match(/^(?:the number of )?(.+?) in your graveyard$/)){const q=lnp(m[1]);return q&&'g'+q.flt}
  if(/^creatures? (?:it|~) devoured$/.test(s))return'dvk';if(m=s.match(/^(?:the number of )?(.+?) that entered (?:the battlefield )?under your control this turn$/)){const q=lnp(m[1]);return q&&q.who!=='O'&&!/[!:;,]/.test(q.flt)?'etn.'+q.flt:null}  if(/^(the number of )?cards in your hand$/.test(s))return'hn';if(/^creatures? in your party$/.test(s))return'pty';if(m=s.match(/^your devotion to (white|blue|black|red|green)$/))return'v'+({white:'W',blue:'U',black:'B',red:'R',green:'G'})[m[1]];if(/^(the number of )?(your )?opponents?( you have)?$/.test(s))return'fo';
  if(/^(?:the amount of )?life you(?:'ve)? gained this turn$/.test(s))return'lg';
  if(/^creatures? that died this turn$|^the number of creatures that died this turn$/.test(s))return'dn';
  if(/^(its|that creature's) power$/.test(s))return'tp';if(/^(its|that creature's) toughness$/.test(s))return'tt';if(/^~'s power$/.test(s))return'op';if(/^~'s toughness$/.test(s))return'oq';if(/^(its|that (?:card|spell|creature)'s) mana value$/.test(s))return'tm';if(m=s.match(/^the target's (mana value|power|toughness)$/))return{'mana value':'Tm',power:'Tp',toughness:'Tt'}[m[1]];if(/^the sacrificed (?:creature|artifact|permanent|enchantment)'s mana value$/.test(s))return'sm';if(/^the sacrificed creature's power$/.test(s))return'sp';if(/^the sacrificed creature's toughness$/.test(s))return'st';
  {const q=s.match(/^(?:the number of )?(\+1\/\+1|[a-z]+)? ?counters? on (~|it|this \w+)$/);if(q){const k=q[1]&&lck(q[1]);return!q[1]?'cs':k==='p1'?'c1':k&&CTG.test(k)?'c:'+k:k?'qc':null}}
  if(/^(the )?(life lost|damage dealt|life gained) this way$/.test(s))return'@';if(/^the greatest power among creatures you control$/.test(s))return'gp';if(/^(?:the number of )?attacking creatures?$/.test(s))return'aCreature.atkr';if(m=s.match(/^other attacking (.+?)s?$/)){const q=lnp(m[1]);if(q&&q.who!=='O'&&!/[!:;#]/.test(q.flt))return'oat.'+(q.flt||'Creature')}if(/^(?:the number of )?cards? you've drawn this turn$/.test(s))return'dwn';
  if(m=s.match(/^the total mana value of (.+?) you control$/)){const q=lnp(m[1]+' you control');if(q&&!q.other&&!/[!:;#,]/.test(q.flt))return'M'+q.flt}
  if(m=s.match(/^the total (power|toughness) of (.+?) you control$/)){const q=lnp(m[2]+' you control');return q&&q.ts==='c'&&!q.other&&!/[!:;#,]/.test(q.flt)?(m[1]==='power'?'P.':'T.')+q.flt:null}
  if(m=s.match(/^(?:the number of )?(.+?) your opponents control$/)){const q=lnp(m[1]);return q&&q.who==='A'&&!q.other&&!/[!:;#,]/.test(q.flt)?'O.'+(q.flt||'Permanent'):null}
  if(m=s.match(/^(.+?) you control with .+$/)){const q=lnp(s);if(q&&q.who==='Y'&&!q.other&&!/[!:;#,]/.test(q.flt))return'n'+q.flt}
  if(m=s.match(/^(?:the number of )?(?:other )?(.+?) (you control|on the battlefield)$/)){const q=lnp(m[1]+' '+m[2]);return q&&(m[2]==='you control'?'n':'a')+q.flt}
  return null}
/* "another target Knight you control": the filter can't say "another", so a qualified other target doesn't read (null) */const pF=q=>{if(q&&q.other&&(q.flt!=='Creature'||q.who!=='A'))return null;if(!q||q.other)return'';const sx=q.who==='O'?'.opp':q.who==='Y'?'.mine':'',f=q.flt==='Creature'?sx.slice(1):(q.flt||(sx?'perm':'')).split('/').map(x=>x+sx).join('/');return f?',,'+f:''};
const P2=(a,b)=>{const f=x=>x.replace('−','-').replace('+','').toLowerCase();return[f(a),f(b)]};
const tokSpec=(n,pt,col,kw,t)=>'{'+[n,pt||'',col||'',kw||'',t].join('~');
const lcols=s=>[...'WUBRG'].filter((_,i)=>['white','blue','black','red','green'][i]&&s.includes(['white','blue','black','red','green'][i])).join('');
const NT={treasure:1,food:1,clue:1,blood:1,map:1,powerstone:1,lander:1,junk:1,mutagen:1};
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
/* a "where X is …" or "for each …" count that no rule below uses would be dropped silently: the sentence is then not understood */
// ---- prevention (requests 174 and 175): psh for the rest of the turn, sd while a permanent is there, npv for damage that can't be prevented ----
// a group of permanents as a filter seen from the controller: "creatures your opponents control" → Creature.opp
function lpvGrp(w){
  const q=lnp(w);if(!q||q.other||/[!:;,#@&]/.test(q.flt))return null;
  const side=q.who==='Y'?'mine':q.who==='O'?'opp':'';
  if(q.flt===''&&!side)return null;
  return q.flt.split('/').map(x=>[x,side].filter(Boolean).join('.')).join('/');
}
// who or what the damage would be dealt to: {w: part of psh, t: a target}
function lpvTo(w){
  w=w.toLowerCase().trim();let m,g;
  if(w==='you')return{w:'Y'};if(w==='players')return{w:'P'};if(w==='~'||w==='him'||w==='her')return{w:'S'};
  if(/^(it|that creature|those creatures|that permanent(?: or player)?)$/.test(w))return w==='those creatures'?null:{w:'Z'};
  if(/^(enchanted|equipped) creature$/.test(w))return{w:'H'};
  if(m=w.match(/^you (?:and|and\/or) (.+)$/)){g=lpvGrp(m[1].replace(/^other /,''));return g?{w:'Y&'+g}:null}
  if(w==='any target')return{t:'cpf',flt:''};if(w==='target player')return{t:'f',flt:''};if(w==='target player or planeswalker')return{t:'pf',flt:''};
  if(/^target /.test(w)){const q=lnp(w);return q&&!q.other&&!/[!:;,#@&]/.test(q.flt)?{t:q.ts,flt:q.flt==='Creature'&&q.who==='A'?'':lpvGrp(w)||''}:null}
  if(/\b(target|each|another|other)\b/.test(w))return null;
  g=lpvGrp(w);return g?{w:g}:null;
}
// whose damage: {w}, {t} a target creature, {w:'?…'} a source of your choice
function lpvFrom(w){
  w=w.toLowerCase().trim();let m;
  const colors=x=>x.split(/ and\/or | or | and |, /).map(y=>({white:'White',blue:'Blue',black:'Black',red:'Red',green:'Green',colorless:'Colorless',artifact:'Artifact',land:'Land'})[y.trim()]);
  if(w==='~')return{w:'S'};if(/^(it|that creature)$/.test(w))return{w:'Z'};if(/^(enchanted|equipped) creature$/.test(w))return{w:'H'};
  if(m=w.match(/^an? (?:(.+) )?source of your choice$/)){if(!m[1])return{w:'?any'};const c=colors(m[1]);return c.every(Boolean)?{w:'?'+c.join('/')}:null}
  if(w==='a creature of your choice with shadow')return null;
  if(m=w.match(/^(?:sources?|a source) (you don't control|an opponent controls|you control)$/))return{w:m[1]==='you control'?'mine':'opp'};
  if(m=w.match(/^(?:an? )?(non-?\w+|[\w ,/]+?) sources?$/)){
    if(/^non/.test(m[1])){const q=lnp(m[1]+' permanents');return q&&q.flt?{w:q.flt}:null}
    const c=colors(m[1].replace(/ sources?\b/g,''));return c.every(Boolean)?{w:c.join('/')}:null}
  if(w==='a source'||w==='sources')return{w:''};
  if(w==='instant and sorcery spells')return{w:'Instant/Sorcery'};
  if(/^target /.test(w)){const q=lnp(w);return q&&q.ts==='c'&&!q.other&&!/[!:;,#@&]/.test(q.flt)?{t:'c',flt:q.flt==='Creature'&&q.who==='A'?'':lpvGrp(w)}:null}
  if(/\b(target|each|another|other|spells?)\b/.test(w))return null;
  const g=lpvGrp(w.replace(/^creatures other than (\w+) and (\w+)$/,'non-$1 non-$2 creatures').replace(/^(attacking|target) (unblocked|blocked) /,'$2 '));return g?{w:g}:null;
}
// what follows for the damage prevented this way
function lpvThen(x,to){
  x=x.trim().replace(/\.$/,'');let m;
  if(!x)return'';
  if(/^you gain life equal to the damage prevented this way$/i.test(x)||/^you gain that much life$/i.test(x))return'H';
  if(/^for each 1 damage prevented this way, put a \+1\/\+1 counter on (?:that creature|it)$/i.test(x)||/^put a \+1\/\+1 counter on (?:that creature|~) for each 1 damage prevented this way$/i.test(x)||/^put that many \+1\/\+1 counters on (?:it|that creature|~)$/i.test(x))return'P';
  if(/^(?:the|that) source's controller draws cards equal to the damage prevented this way$/i.test(x))return'D';
  if(/^each opponent mills that many cards$/i.test(x))return'M';
  if((m=x.match(/^for each 1 damage prevented this way, (create an? .+ token(?: with .+)?)$/i))||(m=x.match(/^(create an? .+ token(?: with .+)?) for each 1 damage prevented this way$/i))){const r=lcl0(m[1],{});const t=r?.length===1&&r[0].match(/^O,1,([^,]+),Y$/);return t&&/^\d+$/.test(t[1])?'O'+t[1]:null}
  return null;
}
// an instruction: "Prevent all combat damage that would be dealt this turn by …", "The next time … would deal damage to … this turn, prevent that damage"
function lpvE(s0){
  const s=s0.trim().replace(/\.$/,'');let m;
  if(/^damage can't be prevented this turn$/i.test(s))return['npv'];
  if(m=s.match(/^(~ deals [^.]+)\. the damage can't be prevented$/i)){const r=lcl0(m[1],{});return r&&r.every(x=>/^[KL],/.test(x))?['npv,S',...r]:null}
  const cut=s.indexOf('. '),head=cut<0?s:s.slice(0,cut),rest=cut<0?'':s.slice(cut+2);
  if(!/ this turn\b/i.test(head)||/ this turn .* this turn/i.test(head))return null;
  const h=head.replace(/ this turn\b/i,'');let all='',amt='',kind='',to='',from='',both=false;
  if(m=h.match(/^prevent (all|the next (\w+)) (combat |noncombat )?damage that would be dealt((?: to| by| and dealt).+)?$/i)){
    amt=m[2]?String(ln(m[2])||''):'';if(m[2]&&!amt)return null;kind=(m[3]||'').trim();
    const t=(m[4]||'').trim();let u;
    if(u=t.match(/^to and dealt by (.+)$/i)){to=from=u[1];both=true}
    else if(u=t.match(/^to (.+?) by (.+)$/i)){to=u[1];from=u[2]}
    else if(u=t.match(/^to (.+)$/i))to=u[1];
    else if(u=t.match(/^by (.+)$/i))from=u[1];
    else if(t)return null;
  }else if(m=h.match(/^prevent all (combat |noncombat )?damage (?:that )?(.+?) would deal(?: to (.+))?$/i)){kind=(m[1]||'').trim();from=m[2];to=m[3]||''}
  else if(m=h.match(/^the next time (.+?) would deal (combat )?damage(?: to (.+))?, prevent that damage$/i)){from=m[1];kind=(m[2]||'').trim();to=m[3]||'';amt='1x'}
  else return null;
  const k=kind.toLowerCase()==='combat'?'c':kind?'n':'',T=to?lpvTo(to):{w:''},F=from?lpvFrom(from):{w:''};
  if(!T||!F||T.flt==null&&T.t||F.t&&F.flt==null)return null;
  if((T.t||F.t)&&/Instant|Sorcery/.test((T.flt||'')+(F.t?F.flt:'')))return null; // a spell as the target
  const then=lpvThen(rest);if(then==null)return null;
  const end=a=>a.join(',').replace(/,+$/,'');
  if(both){
    if(then||amt)return null;
    if(T.t)return T.t==='c'&&k!=='n'?[end(['nby','c',T.flt,k?'':'a','b'])]:null;
    return[end(['psh',T.w,'',k]),end(['psh','',T.w,k])]}
  if(F.t){if(T.t||T.w)return null;if(!then&&!amt&&k!=='n')return[end(['nby','c',F.flt,k?'':'a'])];return null}
  if(T.t)return[end(['pvn',T.t,amt||'*',T.flt,'',then,F.w,k])];
  if(!T.w&&!F.w&&!amt)return k==='c'&&!then?['V']:[end(['psh','','',k,'',then])];
  return[end(['psh',T.w,F.w,k,amt,then])];
}
// as long as the permanent is there: sd,AMOUNT,WHOSE SOURCE,TO WHOM,KIND,SOURCE FILTER,PERMANENT FILTER,not itself,THEN
function lpvS(l){
  let s=l.trim().replace(/\.$/,''),m,q;
  if(/^damage can't be prevented$/i.test(s))return['N:npv'];if(/^combat damage can't be prevented$/i.test(s))return['N:npv,c'];
  if(/^combat damage that would be dealt by creatures you control can't be prevented$/i.test(s))return['N:npv,c,Y'];
  if(/^damage that would be dealt by ~ can't be prevented$/i.test(s))return['N:npv,,S'];
  if(/ this turn\b| this combat\b/i.test(s))return null;
  let amt='0',kind='',to='',from='',rest='';
  if(m=s.match(/^prevent all (combat |noncombat )?damage that would be dealt((?: to| by).+)$/i)){
    kind=m[1]||'';const t=m[2].trim();let u;
    if(/\. /.test(t)||/to and dealt by/i.test(t))return null;
    if(u=t.match(/^to (.+?) by (.+)$/i)){to=u[1];from=u[2]}else if(u=t.match(/^to (.+)$/i))to=u[1];else from=t.slice(3);
  }else if(m=s.match(/^prevent all (combat |noncombat )?damage (?:that )?(.+?) would deal to (.+)$/i)){kind=m[1]||'';from=m[2];to=m[3]}
  else if(m=s.match(/^if (.+?) would deal (combat |noncombat )?damage to (.+?), prevent (that damage|(\w+) of that damage|all but 1 of that damage)(?:, where X is ([^.]+))?( and [^.]+)?(?:\. (.+))?$/i)){
    from=m[1];kind=m[2]||'';to=m[3];rest=m[8]||(m[7]||'').replace(/^ and /,'');
    if(/^all but/i.test(m[4]))amt='m1';else if(m[5]){const n=/^x$/i.test(m[5])?m[6]&&lcount(m[6]):ln(m[5]);if(!n||/[,;:]/.test(n))return null;amt='-'+n}
  }else if(m=s.match(/^if (combat |noncombat )?damage would be dealt to (.+?), prevent that damage( and [^.]+)?(?:\. (.+))?$/i)){kind=m[1]||'';to=m[2];rest=m[4]||(m[3]||'').replace(/^ and /,'')}
  else return null;
  const then=lpvThen(rest);if(then==null||then&&amt!=='0')return null;
  const k=/^combat/i.test(kind)?'c':kind?'n':'';
  // the source
  let own='A',sf='';from=from.toLowerCase().trim();
  if(from==='~')own='S';
  else if(from&&from!=='a source'&&from!=='sources'){
    if(m=from.match(/^(.+?) (you control|you don't control|an opponent controls|your opponents control)$/)){own=m[2]==='you control'?'Y':'O';from=m[1]}
    if(from==='a spell'){sf='Instant/Sorcery';return null}
    if(!/^(a source|sources|a spell)$/.test(from)){const F=lpvFrom(from.replace(/^an? (?=(?:non)?\w+(?: \w+)?$)(?!.*source)/,''));if(!F||F.t||/^[?SZH]$|^\?/.test(F.w))return null;sf=F.w}
  }
  // the recipients: several parts are several rules
  const R=[];to=to.toLowerCase().trim();
  const part=w=>{
    if(w==='you')return['Y','-',''];if(w==='a player'||w==='players')return['A','-',''];if(w==='an opponent')return['O','-',''];
    if(w==='~')return['A','@s',''];if(/^(equipped|enchanted) creature$/.test(w))return['A','@h',''];
    let o='';w=w.replace(/^(other|another) /,()=>(o='o',''));q=lnp(w);
    if(!q||q.other||/[!:;,#@&]/.test(q.flt)||/\btarget\b/.test(w))return null;
    return[q.who==='Y'?'Y':q.who==='O'?'O':'A',q.flt||'perm',o]};
  const two=to.match(/^(you) (?:and|or) (.+)$/);
  if(to===''&&!sf&&own==='A')return null;
  for(const w of to===''?['']:two?[two[1],two[2]]:[to]){const r=w===''?['A','','']:part(w);if(!r)return null;R.push(r)}
  if(then&&R.length>1&&then!=='H')return null;
  return R.map(([t,f,o])=>('N:'+['sd',amt,own,t,k,sf,f,o,then].join(',')).replace(/,+$/,''));
}
// ---- revealing from libraries (requests 176 and 177) ----
function lrvE(s0,X){
  const s=s0.trim().replace(/\.$/,'').replace(/\. X can't be 0$/i,'');let m;
  // "each player reveals the top card of their library. For each nonland card revealed this way, … Then each player draws a card"
  if(m=s.match(/^each player reveals the top card of their library(, then draws a card)?\. (.+)$/i)){
    const out=m[1]?['rva,A','D,1,A']:['rva,A']; // a drawn card still counts as revealed
    for(let t of m[2].split(/\. /)){
      t=t.replace(/^then /i,'');let q,add='';
      if(/^each player draws a card$/i.test(t)){out.push('D,1,A');continue}
      if(q=t.match(/^for each (.+? card) revealed this way, (.+)$/i)){t=q[2];add=' for each '+q[1]+' revealed this way'}else if(!/revealed this way/.test(t))return null;
      for(let e of t.split(/ and (?=you gain)/i)){
        e=e.replace(/^you (?=create|investigate)/i,'').replace(/^investigate$/i,'create a Clue token').replace(/^you gain 1 life$/i,'you gain 1 life');
        const r=lcl(e+add,X);if(!r||r.length!==1||!/,rv\./.test(r[0]))return null;out.push(r[0])}
    }
    return out;
  }
  if(/^each player reveals the top card of their library, loses life equal to that card's mana value, then puts it into their hand$/i.test(s))return['rva,A,lh'];
  // "…. Its controller reveals cards from the top of their library until they reveal …"
  const at=s.search(/(?:^|\. |, then |\. Then )(?:(?:you may )?reveal|(?:target (?:player|opponent)|each opponent|that player|its controller|that creature's controller|defending player) reveals) cards from the top of /i);
  if(at<0)return null;
  if(at>0){
    const head=s.slice(0,at),tail=s.slice(at).replace(/^(?:\. (?:then )?|, then )/i,''),r=lcl(head,X),z=r&&lrvE(tail,X);
    if(!z||r.some(x=>/^\?/.test(x)))return null;
    if(z.some(x=>/^ru,Z|~/.test(x))&&!r.some(x=>/^(K|t|F|p),/.test(x)))return null;
    return[...r,...z.map(x=>x.replace(/^ru,X/,'ru,Z'))]; // "that player" is the target's controller
  }
  m=s.match(/^(you may )?(reveal|.+? reveals) cards from the top of (?:your|their) library until (?:(?:you|they) reveal |)(.+?)(?: (?:is|are) revealed)?((?:\.|,(?: then)?) .+)$/i);
  if(!m)return null;
  let tail=m[4],hn='';{const h=tail.match(/^, where X is (.+?)(\..+)$/i);if(h){hn=lcount(h[1]);if(!hn||/[!:;,]/.test(hn))return null;tail=h[2]}}
  const S=m[2].toLowerCase(),who={'reveal':'Y','target player reveals':'T','target opponent reveals':'To','each opponent reveals':'O','that player reveals':'X','its controller reveals':'Z',"that creature's controller reveals":'Z','defending player reveals':'F'}[S];
  if(!who)return null;
  let w=m[3],n='',rel='',q;
  if(q=w.match(/^(.+? card) that shares a (creature|card) type with (?:it|that (?:permanent|creature)|the sacrificed (?:creature|permanent))$/i)){w=q[1];rel=q[2]==='card'?'~card':'~ct'}
  else if(q=w.match(/^(.+? card) with (higher|lesser) mana value$/i)){w=q[1];rel=q[2]==='higher'?'~gt':'~lt'}
  if(q=w.match(/^(\w+) (.+? cards)$/i)){n=/^x$/i.test(q[1])?hn||'x':String(ln(q[1])||'');if(!n||n==='1')return null;w=q[2]}
  else if(hn)return null;
  else if(!/^an? /i.test(w))return null;
  const F=/^an? card$/i.test(w)&&rel?{flt:''}:lnp(w.replace(/^an? /i,''));
  if(!F||F.other||!F.flt&&!rel&&!/permanent card/.test(w)||/[!:;,#@~]|caepl/.test(F.flt))return null;
  if(/\bpermanent cards?\b/i.test(w))F.flt=F.flt?F.flt.split('/').map(x=>'perm.'+x).join('/'):'perm';
  const rest=tail.replace(/^(?:\.|,)(?: then)? /,'').replace(/^if (?:you|they) do, /i,'').replace(/^then /i,''),L='(?:your|their|its owner\'s) library';
  const it="(?:that card|the (?:\\w+ )?card|(?:those|all) (?:\\w+ )?cards(?: revealed this way)?)",oth='(?:the rest(?: of the revealed cards)?|all other cards revealed this way)';
  const away=x=>new RegExp(`^${oth} on the bottom of ${L}(?: in (?:a random|any) order)?$`,'i').test(x)?'b':new RegExp(`^${oth} into (?:your|their) graveyard$`,'i').test(x)?'g':new RegExp(`^${oth} into ${L}$`,'i').test(x)?'s':'';
  const end=(d,r)=>[['ru',who,F.flt+rel,n,d,r,m[1]||X?.may?'may':''].join(',').replace(/,+$/,'')];
  const say=rest.replace(/^(?:that player|the player|you|they) puts? /i,'put ').replace(/^puts /i,'put ');
  if(q=say.match(new RegExp(`^put ${it} into (?:your|their) hand(?: and|, then) (?:puts? )?(.+)$`,'i'))){const r=away(q[1]);return r?end('h',r):null}
  if(/^put (?:those cards|all cards revealed this way) into (?:your|their) graveyard$/i.test(say))return who==='Y'&&!/^those/.test(say.slice(4))?end('g','g'):end('g','g');
  if(q=say.match(new RegExp(`^put ${it} onto the battlefield(?: (under your control))?( tapped)?( and attacking)?( under your control)?(?: and|, then|\\. (?:then )?)(?:that player )?(?: ?(puts?|shuffles?))?(?: (.+))?$`,'i'))){
    const d=(q[1]||q[4]?'y':'b')+(q[3]?'ta':q[2]?'t':''),v=(q[5]||'').toLowerCase(),o=(q[6]||'').trim();
    if(/^shuffle/.test(v)&&!o)return end(d,'s');
    const r=away(o);return r&&(r==='s')===/^shuffle/.test(v)?end(d,r):null}
  return null;
}
// requests 178 to 182: phasing out, all others with the same name, spells as though they had flash this turn, mana that
// stays until end of turn, colors and land types until end of turn
// "~ becomes a copy of another target creature until end of turn, except it has this ability" (bcp)
function lcopyX(t){
  const R=[];
  for(const x0 of t.replace(/^except /i,'').split(/,? and (?=it's |it has |it isn't |its name )|, (?:and )?(?=it's |it has |it isn't |its name )/i)){
    const x=x0.trim();let m;
    if(/^it has this ability$/i.test(x))R.push('self');
    else if(/^its name is ~$/i.test(x))R.push('nm');
    else if(/^it isn't legendary$/i.test(x))R.push('nl');
    else if(/^it's legendary in addition to its other types$/i.test(x))R.push('leg');
    else if(m=x.match(/^it's (\d+\/\d+)$/i))R.push('pt:'+m[1]);
    else if(m=x.match(/^it's an? ((?:[A-Z][a-z]+ )*(?:artifact |enchantment |creature )?)in addition to its other types$/)){
      const T=m[1].trim().split(' ').filter(Boolean).map(w=>w[0].toUpperCase()+w.slice(1));if(!T.length)return null;R.push('t:'+T.join(' '))}
    else if(m=x.match(/^it has ([a-z ]+?)( and this ability)?$/i)){const k=lkw(m[1]);if(!k||/^this ability$/i.test(m[1]))return null;R.push('k:'+k);if(m[2])R.push('self')}
    else return null;
  }
  return R.join('+');
}
// the exceptions of a token copy: everything lcopyX knows, plus colors, creature types and counters (request 220)
function lcopyE(t){
  const COL={white:'W',blue:'U',black:'B',red:'R',green:'G',colorless:'C'},R=[];
  const s=t.replace(/^except /i,'').replace(/\b(?:the token|the tokens|they)(?='re| (?:isn't|aren't|has|have|is|are|enters?|gains?)\b)/gi,'it').replace(/\bit're\b/gi,"it's").replace(/\bit (?:is|are)\b/gi,"it's").replace(/\bit aren't\b|\bit's not\b/gi,"it isn't").replace(/\bit (?:have|gains?)\b/gi,'it has').replace(/\bit enter\b/gi,'it enters').replace(/ if that \w+ is legendary$/i,'');
  if(/["⟦]/.test(s))return null;
  for(let x of s.split(/,? and (?=it's |it has |it isn't |it enters |has )|, (?:and )?(?=it's |it has |it isn't |it enters |has )/i)){
    let m;x=x.trim().replace(/^has /i,'it has ');
    if(/^it isn't legendary$/i.test(x)){R.push('nl');continue}
    if(m=x.match(/^it enters with (an|two|three|four|five) additional \+1\/\+1 counters? on it$/i)){R.push('c:'+(m[1]==='an'?1:ln(m[1])));continue}
    if(m=x.match(/^it has ([a-z, ]+)$/i)){const k=lkw(m[1]);if(!k)return null;R.push('k:'+k);continue}
    if(m=x.match(/^it's (\d+\/\d+)$/i)){R.push('pt:'+m[1]);continue}
    if(m=x.replace(/$/,' ').match(/^it's (?:an? )?(?:(\d+\/\d+) )?((?:(?:white|blue|black|red|green|colorless)(?:,? and |, | ))*)((?:[A-Z][\w-]+ )*)((?:artifacts? |enchantments? |creatures? )*)(in addition to its other (colors and )?(?:creature )?types )?(?:with ([a-z, ]+) )?$/)){
      const cols=(m[2].match(/white|blue|black|red|green|colorless/g)||[]).map(w=>COL[w]).join(''),sub=m[3].trim(),kinds=(m[4].match(/artifact|enchantment|creature/g)||[]).map(w=>w[0].toUpperCase()+w.slice(1));
      if(!m[1]&&!cols&&!sub&&!kinds.length)return null;
      if(!m[5]&&kinds.some(k=>k!=='Creature'))return null; // it would lose its other card types
      if(m[1])R.push('pt:'+m[1]);
      if(cols)R.push((m[6]?'cad:':'col:')+cols);
      if(m[5]){const T=[...kinds,...sub.split(' ').filter(Boolean)];if(T.length)R.push('t:'+T.join(' '))}
      else if(sub)R.push('sub:'+sub);
      if(m[7]){const k=lkw(m[7]);if(!k)return null;R.push('k:'+k)}
      continue}
    return null}
  return R.join('+')||null;
}
function lbcp(s0,X){
  let s=s0,eot='',ex='',m;
  if(m=s.match(/^until end of turn, (.+)$/i)){eot='t';s=m[1]}
  if(m=s.match(/^(.+?), (except .+)$/i)){s=m[1];ex=m[2];if(/ until end of turn$/i.test(ex)&&!eot){eot='t';ex=ex.replace(/ until end of turn$/i,'')}}
  if(/ until end of turn$/i.test(s)){eot='t';s=s.replace(/ until end of turn$/i,'')}
  if(ex&&(ex=lcopyX(ex))==null)return null;
  const aim=t=>{const q=lnp(t);return q&&!q.other&&!/[!:;,?@~#]/.test(q.flt)?[q.flt==='Permanent'?'':q.flt,q.who]:null},out=(q,mode,w)=>[`bcp,${q[0]},${q[1]},${eot},${ex},${mode||''},${w||''}`.replace(/,+$/,'')];
  if(m=s.match(/^(?:(?:have )?(?:~|it) becomes?) a copy of (?:up to one )?(?:another |other )?target (.+)$/i)){const q=aim(m[1]);return q&&out(q)}
  if(/^(?:have )?(?:~|it) becomes? a copy of (?:that creature|it)$/i.test(s)&&!X?.part)return out(['',''],/^have /i.test(s)||X?.may?'Jm':'J');
  if((m=s.match(/^each (other )?(.+?) becomes a copy of target (.+)$/i))||(m=s.match(/^choose target ([^.]+)\. each (other )?(.+?) becomes a copy of that (?:creature|artifact|permanent)$/i))&&(m=[0,m[2],m[3],m[1]])){
    const q=aim(m[3]),w=aim(m[2].replace(/ other than the chosen creature/i,''));
    if(!q||!w||w[1]==='O'||!m[1]&&!/ other than the chosen creature/i.test(m[2])&&!/you control$/.test(m[2]))return null;
    const W=(w[0]||'Permanent')+(w[1]==='Y'?'.mine':'');
    if(/\//.test(W)&&w[1]==='Y')return null;
    return out(q,'M',W);
  }
  return null;
}
// "create a token that's a copy of …", control over many permanents, "exile cards until …, you may cast it" (requests 189 to 191)
function lcpT(s0,X){
  let s=s0.trim().replace(/\.$/,'').replace(/^then /i,'').replace(/’/g,"'"),kw='',eot='',ex='',tap='',till='',m;
  const F=q=>q&&!/[!:;,?@~#]/.test(q.flt)?q.flt==='Permanent'?'perm':q.flt:null;
  if(m=s.match(/^(.+?)\. (?:exile|sacrifice) (?:that token|those tokens|it|them|the tokens?) at the beginning of the next end step$/i)){eot=/\. sacrifice/i.test(s)?'s':'x';s=m[1]}
  else if(m=s.match(/^(.+?)\. at the beginning of the next end step, (exile|sacrifice) (?:that token|those tokens|it|them)$/i)){eot=/^s/i.test(m[2])?'s':'x';s=m[1]}
  if(m=s.match(/^(.+?)\. (?:that token gains?|those tokens gain|it gains|they gain|the tokens? gains?) haste( until end of turn)?$/i)){if(m[2])till='u:H';else kw='H';s=m[1]}
  // "… Exile that token at end of combat."
  if(!eot&&(m=s.match(/^(.+?)\. (exile|sacrifice) (?:that token|those tokens|it|them|the tokens?) at end of combat$/i))){eot=/^s/i.test(m[2])?'cq':'cx';s=m[1]}
  // haste until your next turn matters on your own turns only
  if(!till&&!kw&&(m=s.match(/^(.+?)\. (?:that (?:token|creature) gains?|those tokens gain|it gains|they gain|the tokens? gains?) haste until (?:end of turn|your next turn)$/i))){till='u:H';s=m[1]}
  // what comes first: exile the card, or an effect on the target that is copied
  let first='',lead=null,each=0;
  if(m=s.match(/^exile (?:it|that card)\. (?:if you do|then), (create .+)$/i)){first='J';s=m[1]}
  else if(m=s.match(/^exile ((?:up to one )?(?:other )?target .+? card (?:with .+? )?from (?:your|a|an opponent's) graveyard|a .+? card from your graveyard)\. (?:(?:if you do|if you exiled a card this way|then), )?(create .+)$/i)){first=m[1];s=m[2]}
  else if(m=s.match(/^((?:return|destroy|exile) (?:up to one )?target [^.]+?)\. (?:you )?(create .+? of (?:that \w+|it)(?:,? except .+)?)$/i)){lead=lcl(m[1]);if(!lead||lead.length!==1||!/^K,[^;]*$/.test(lead[0])||/^K,[^,]*,[#-]/.test(lead[0]))return null;s=m[2]}
  else if(m=s.match(/^choose (up to )?(two|three|four) (target .+?)\. for each of (?:those \w+|them), create a( tapped)? (token that's a copy of )(?:that \w+|it)((?:, except .+)?)$/i)){if(!m[1])return null;each=ln(m[2]);s=`create a${m[4]||''} ${m[5]}${m[3].replace(/creatures\b/,'creature').replace(/permanents\b/,'permanent').replace(/artifacts\b/,'artifact')}${m[6]}`}
  if(m=s.match(/^(.+?),? (except .+)$/i)){
    s=m[1];let t=m[2];
    if(m=t.match(/^except (?:it has|they have|the token has|the tokens have) haste and "at the beginning of the end step, (sacrifice|exile) (?:~|this (?:token|permanent|creature|artifact))\.?"$/i)){kw='H';eot=/^s/i.test(m[1])?'s':'x'}
    else{ex=lcopyX(t.replace(/\b(?:the token|the tokens|they) (?=isn't|aren't|has|have|is|are)/gi,'it ').replace(/\bit aren't\b/gi,"it isn't").replace(/\bit have\b/gi,'it has').replace(/\bnot legendary\b/i,'not legendary').replace(/\bit's not legendary\b/i,"it isn't legendary").replace(/ if that \w+ is legendary$/i,''));if(!ex)ex=lcopyE(t);if(!ex||/(^|\+)(self|nm|leg)/.test(ex))return null;
      ex=ex.split('+').map(x=>x.startsWith('pt:')?x:x).join('+')}
  }
  if(till)ex=ex?ex+'+'+till:till;
  // "create two tokens that are copies of …": the same with a number (the ninth argument)
  let cnt='';
  if(m=s.match(/^create (two|three|four|five|x|that many)( tapped and attacking| tapped)? tokens that are copies of (.+?)( and that are tapped and attacking)?(?:, where x is ([^,.]+))?$/i)){
    cnt=m[5]?lcount(m[5]):/^x$/i.test(m[1])?'x':/^that/i.test(m[1])?'':ln(m[1]);if(!cnt||/[!:;,#]/.test(cnt)||m[5]&&!/^x$/i.test(m[1]))return null;
    s=`create a${m[4]?' tapped and attacking':m[2]||''} token that's a copy of ${m[3].replace(/^them$/i,'it')}`}
  if(m=s.match(/^for each (.+?), create a( tapped and attacking| tapped)? token that's a copy of (?:that (?:creature|permanent|artifact|token|enchantment)|it)$/i)){
    const q=lnp(m[1]);let f=F(q);if(!f||q.other||q.who!=='Y')return null;
    tap=m[2]?/attacking/.test(m[2])?'a':'t':'';f=f.split('/').map(x=>x+'.mine').join('/');
    return[['cp','F',f,eot,kw,'','',tap,ex].join(',').replace(/,+$/,'')]}
  if(m=s.match(/^create a( tapped and attacking| tapped)? token that's a copy of (.+?)( and that's tapped and attacking)?$/i)){
    tap=m[3]||/attacking/.test(m[1]||'')?'a':m[1]?'t':'';
    const w=m[2].toLowerCase();let c,f='',J=null;
    /* a card in a graveyard, exiled first or not: J with C or X */{
      const g=(first&&first!=='J'?/^(?:it|that card)$/.test(w)?first:'':m[2]).match(/^(up to one )?(?:(?:other )?target|an?) (.+? card(?: with .+?)?) (?:in|from) (your|a|an opponent's) graveyard$/i);
      if(first&&first!=='J'&&!g)return null;
      if(g){const q=lnp(g[2]);const F2=q&&!q.other&&!/[!:;,?@~#]/.test(q.flt)?q.flt.replace(/\.?\bCard\b/g,'').replace(/^\./,''):null;if(!F2||/^an /i.test(g[3])||cnt==='x')return null;J=['J','1',g[3]==='your'?'Y':'A',F2,first?'X':'C','',eot,kw,tap,ex,cnt]}}
    if(J)return[J.join(',').replace(/,+$/,'')];
    if(lead)return/^(?:it|that \w+)$/.test(w)?[lead[0],['cp','Z','',eot,kw,'','',tap,ex,cnt].join(',').replace(/,+$/,'')]:null;
    if(first==='J')return/^(?:it|that \w+)$/.test(w)?[['cp','Jx','',eot,kw,'','',tap,ex,cnt].join(',').replace(/,+$/,'')]:null;
    // "the exiled card" may mean something exiled long ago (Phantom Steed); what a cost exiled is "that card", see E below
    if(/^the sacrificed (?:creature|artifact|permanent)$/.test(w))return[['cp','V','',eot,kw,'','',tap,ex,cnt].join(',').replace(/,+$/,'')];
    if(/^(?:~|this creature)$/.test(w))c='S';
    else if(w==='it')c='I';
    else if(/^that (?:creature|artifact|permanent|enchantment|token|land|card)$/.test(w))c='That';
    else if(/^(?:equipped|enchanted) (?:creature|artifact|permanent|land)$/.test(w))c='X';
    else if(/^(?:another )?target /.test(w)){
      const q=lnp(w);f=F(q);if(f==null)return null;
      if(q.who==='O')f=f.split('/').map(x=>x+'.opp').join('/');
      if(q.other)f=f.split('/').map(x=>x+'.oth').join('/');
      c=q.who==='Y'?'T':'A'}
    else return null;
    return[['cp',c,f,eot,kw,'','',...(tap||ex||cnt||each?[tap,ex]:[]),...(cnt||each?[cnt]:[]),...(each?[each]:[])].join(',')]}
  return null;
}
function lgcm(s0){
  let s=s0.trim().replace(/\.$/,'').replace(/^then /i,'').replace(/’/g,"'"),m,q;
  const F=q=>q&&!q.other&&!/[!:;,?@~#]/.test(q.flt)&&(q.flt||q.ts==='caepl')?/^(?:Permanent|caepl)$/.test(q.flt)?'':q.flt:null;
  const W="(?:them|(?:those|that) \\w+)",G="(?:they|those \\w+) gain haste until end of turn";
  const who=q=>q.who==='O'?'O':q.who==='Y'?null:'A';
  const mass=(t,mode)=>{
    if(m=t.match(/^(.+?) (?:that )?(target (?:player|opponent)|that player) controls?$/i)){const q=lnp(m[1]),f=F(q);return f==null?null:[`gcm,${/opponent/i.test(m[2])?'To':/target/i.test(m[2])?'T':'X'},${f}${mode?','+mode:''}`.replace(/,$/,'')]}
    if(/\byou own$/i.test(t)){const q=lnp(t.replace(/ you own$/i,'')),f=F(q);return f==null?null:[`gcm,Y,${f}${mode?','+mode:''}`.replace(/,$/,'')]}
    if(/chosen|goaded|suspected|noncommander|commanders|named|counter/i.test(t))return null;
    const q=lnp(t),f=F(q),w=q&&who(q);return f==null||!w?null:[`gcm,${w},${f}${mode?','+mode:''}`.replace(/,$/,'')]};
  if(m=s.match(new RegExp(`^gain control of all (.+?) until end of turn\\. untap ${W}\\. ${G}$`,'i')))return mass(m[1],'e');
  if(m=s.match(new RegExp(`^untap all (.+?) and gain control of them until end of turn\\. ${G}$`,'i')))return mass(m[1],'e');
  if(m=s.match(/^gain control of all (.+?) until end of turn$/i))return mass(m[1],'u');
  if(m=s.match(/^(?:you )?gain control of all (.+?), then untap all \w+$/i))return mass(m[1],'h');
  if((m=s.match(/^(?:you )?gain control of (?:all|each) (.+)$/i))&&!/ for as long as | until /i.test(m[1]))return mass(m[1],'');
  if(m=s.match(/^untap all creatures you control and all creatures target opponent controls\. you and that opponent each gain control of all creatures the other controls until end of turn\. those creatures gain haste until end of turn$/i))return['gcm,To,Creature,x'];
  if(m=s.match(/^each player gains control of all (.+?) they own$/i)){const f=F(lnp(m[1]));return f==null?null:[`own${f?','+f:''}`]}
  if(m=s.match(/^(target (?:player|opponent)|an opponent|that player) gains control of (?:~|(it))$/i))return m[2]?null:[`dnt,S,${/player$/i.test(m[1])&&/target/i.test(m[1])?'T':/target/i.test(m[1])?'To':/^an/i.test(m[1])?'o':'X'}`];
  if(m=s.match(/^(target (?:player|opponent)|that player) gains control of target (.+? you control)$/i)){
    q=lnp(m[2]);const f=F(q);if(f==null||q.who!=='Y')return null;
    return/target/i.test(m[1])?[`ply,${/opponent/i.test(m[1])?'To':'T'}`,`dnt,T,V${f?','+f:''}`]:[`dnt,T,X${f?','+f:''}`]}
  return null;
}
// "attach target Equipment you control to target creature you control" (op eqa). I stands for "it": the trigger says whom
// that means (add in learn).
function leqa(s0,X){
  const s=s0.trim().replace(/\.$/,'').replace(/’/g,"'").replace(/^you may /i,''),m=s.match(/^attach ((?:up to one )?.+?) to (.+)$/i);
  if(!m||X?.part||/["⟦]/.test(s)||/\. /.test(s))return null;
  let flags='',n='',what=null,onto=null,t=m[1].trim(),q,x;
  const side=q=>{
    if(!q||q.other||/[!:;,?@~#]/.test(q.flt))return null;
    const w={Y:'mine',O:'opp',A:''}[q.who];
    if(w==null)return null;
    return (q.flt==='Permanent'?'':q.flt).split('/').map(y=>[y,w].filter(Boolean).join('.')).join('/');
  };
  if(/^~$/.test(t))what='S';
  else if(/^it$/i.test(t))what='I';
  else if(/^that (?:equipment|aura)$/i.test(t))what='J';
  else if(x=t.match(/^(up to one |any number of )?(target )?(.+)$/i)){
    if(!x[2]&&!/any/i.test(x[1]||'')&&!/^an? /i.test(x[3]))return null;
    if(/any/i.test(x[1]||''))n='*';else if(x[1])flags+='o';
    if(!/target/i.test(s))flags+='n';
    q=side(lnp(x[3]));
    if(!q||!q.split('/').every(y=>/^(?:Aura|Equipment)(?:\.|$)/.test(y)))return null;
    what=q;
  }
  t=m[2].trim();
  if(/^~$/.test(t))onto='S';
  else if(/^it$/i.test(t))onto='I';
  else if(/^that creature$/i.test(t))onto='J';
  else if(x=t.match(/^(up to one )?(target |an? )(.+)$/i)){
    if(x[1]&&!flags.includes('o'))flags+='o';
    q=side(lnp(x[3]));
    if(!q||/^(?:Aura|Equipment|Land|Artifact|Enchantment)(?:\.|$)/.test(q))return null;
    onto=q;
  }
  if(!what||!onto||what==='I'&&onto==='I'||/^[SJI]$/.test(what)&&/^[SJ]$/.test(onto)&&what===onto)return null;
  if(/^[SI]$/.test(what)&&(onto==='J'||onto==='Creature.mine'&&!flags))return null; // ops atl and at
  return[['eqa',what,onto,n,flags].join(',').replace(/,+$/,'')];
}
// "gains your choice of flying, deathtouch, or lifelink until end of turn", "put your choice of a flying counter or a
// lifelink counter on it" (op ckw)
const CHOICEKW={flying:'F',reach:'R',trample:'T',haste:'H',vigilance:'V',deathtouch:'D',lifelink:'L','first strike':'1','double strike':'2',indestructible:'I',hexproof:'X',menace:'M'};
function lckw(s0,X){
  let s=s0.trim().replace(/\.$/,'').replace(/’/g,"'"),m,x;
  if(!/your choice of/i.test(s))return null;
  const keys=t=>{
    const L=t.split(/,? or |,? and |, /).map(w=>w.trim().replace(/^an? /,'').replace(/ counter$/,'')).filter(Boolean).map(w=>w==='+1/+1'?'+':CHOICEKW[w.toLowerCase()]);
    return L.length>1&&L.every(Boolean)&&new Set(L).size===L.length?L.join(''):null;
  };
  // the target is named by an effect that changes nothing, the choice is made while it resolves
  const aim=w=>{const r=lcl0(w+' gets +7/+7 until end of turn',X);return r?.length===1&&/^p,7,7,/.test(r[0])?r[0].replace('p,7,7','p,0,0'):null};
  s=s.replace(/^until end of turn, (~ gets -1\/-1 and gains your choice of .+)$/i,'$1 until end of turn');
  if(m=s.match(/^(~|it|(?:up to one )?(?:another |other )?target .+?) (?:gets -1\/-1 and )?gains your choice of (.+) until end of turn$/i)){
    const k=keys(m[2]);if(!k||k.includes('+'))return null;
    if(/target/i.test(m[1])){const t=/-1\/-1/.test(s)?null:aim(m[1]);return t&&[t,`ckw,${k},Z`]}
    if(/^it$/i.test(m[1])&&X?.part)return null;
    const who=m[1]==='~'?'S':'I';
    return[.../gets -1\/-1/.test(s)?(who==='S'?['b,-1,-1,']:[null]):[],`ckw,${k},${who}`].every(Boolean)?[.../gets -1\/-1/.test(s)?['b,-1,-1,']:[],`ckw,${k},${who}`]:null;
  }
  if(m=s.match(/^put an? \+1\/\+1 counter on ~\. it (gains your choice of .+)$/i)){const r=lckw('~ '+m[1],X);return r&&['P,1,S',...r]}
  if(m=s.match(/^(create an? .+? creature token(?: with [^.]+)?)\. put your choice of (.+?) counter on it$/i)){
    const r=lcl(m[1],X),k=keys(m[2]+' counter');
    return r?.length===1&&/^O,1,/.test(r[0])&&k?[r[0],`ckw,${k},N,c`]:null}
  s=s.replace(/^put your choice of a counter from among (.+?), and (.+) on (~|target .+)$/i,'put your choice of $1, or $2 counter on $3');
  if(m=s.match(/^put your choice of (.+?) counter on (~|target .+)$/i)){
    const k=keys(m[1]+' counter');if(!k)return null;
    if(m[2]==='~')return[`ckw,${k},S,c`];
    const t=aim(m[2]);return t&&[t,`ckw,${k},Z,c`]}
  return null;
}
// "exchange control of …" (op swc)
function lswc(s0){
  let s=s0.trim().replace(/\.$/,'').replace(/^then /i,'').replace(/’/g,"'"),m,fl='';
  if(m=s.match(/^(.+?)\. if you don't or can't make an exchange, sacrifice ~\. this ability still resolves if its target becomes illegal$/i)){s=m[1];fl='x'}
  if(!(m=s.match(/^exchange control of (.+)$/i)))return null;
  let w=m[1].replace(/ that shares? (?:one of those types|a card type) with it(?= an opponent controls| you don't control|$)/i,x=>/those/.test(x)?'@a':'@t'),rel='';
  if(m=w.match(/@(\w)/)){rel=m[1];w=w.replace(m[0],'')}
  const one=t=>{
    let k='A',x=t.trim(),y;
    if(y=x.match(/^(.+?) you neither own nor control$/i)){k='N';x=y[1]}
    const q=lnp(x);if(!q||q.other||/[!:;,?@~#]/.test(q.flt)||!(q.flt||q.ts==='caepl'))return null;
    return{s:k==='N'?k:q.who==='Y'?'Y':q.who==='O'?'O':'A',f:q.flt==='Permanent'?'':q.flt};
  };
  const out=(a,b,sides)=>[['swc',a,b,sides,rel,fl].join(',').replace(/,+$/,'')];
  if(m=w.match(/^~ and (up to one )?target (.+)$/i)){
    if(!!m[1]!==(fl==='x'))return null;
    const b=one(m[2]);return b&&out('S',b.f,'A'+b.s)}
  if(fl)return null;
  if(m=w.match(/^two (other )?target (.+?)( controlled by different players| that share a (?:card|permanent) type)?$/i)){
    const a=one(m[2]);if(!a)return null;
    if(m[3])rel=/players/.test(m[3])?'d':/card/.test(m[3])?'t':'p';
    const g=m[1]?(a.f||'').split('/').map(x=>[x,'oth'].filter(Boolean).join('.')).join('/'):a.f;
    return out(g,g,a.s+a.s)}
  if(m=w.match(/^target (.+?) and (?:another )?target (.+)$/i)){
    let t=m[2];
    if(/ with an equal or lesser mana value$/.test(t)){rel='m';t=t.replace(/ with an equal or lesser mana value$/,'')}
    if(/ with power less than or equal to that creature's power/.test(t)){rel='w';t=t.replace(/ with power less than or equal to that creature's power/,'')}
    const a=one(m[1]),b=one(t);return a&&b&&out(a.f,b.f,a.s+b.s)}
  return null;
}
function lxfc(s0,X){
  let s=s0.trim().replace(/\.$/,'').replace(/^then /i,'').replace(/’/g,"'"),m,q,cond='',rest='',mode='';
  m=s.match(/^(shuffle your library, then )?(exile|reveal|(?:target opponent|target player|each opponent|that player|its controller|defending player) exiles) cards from the top of (?:your|their|it|that player's) ?(?:library)? until (?:you|they|that player) (?:exiles?|reveals?) (?:a|an) (.+?) card( with lesser mana value| with mana value \d+ or (?:less|greater))?((?:\.|,(?: then)?) .+)$/i);
  if(!m||m[1])return null;
  const S=m[2].toLowerCase(),who={'exile':'Y','reveal':'Y','target opponent exiles':'To','target player exiles':'T','each opponent exiles':'O','that player exiles':'X','defending player exiles':'F'}[S];
  if(!who)return null;
  const F=lnp(m[3].replace(/, (?=\w+(?:,| or))/g,' or ').replace(/, or /,' or ')+' card'+(/\d/.test(m[4]||'')?m[4]:''));if(!F||F.other||!F.flt||/[!:;,#@~]|caepl/.test(F.flt))return null;
  let t=m[5].replace(/^(?:\.|,)(?: then)? /,'');
  const free='(?:cast (?:that card|it|the exiled card)|play that card)',END="(?:\\. (?:then )?(?:(?:that player|they) puts? |put )(?:the exiled cards|all revealed cards|all exiled cards|each other card exiled this way|the rest)(?: (?:that weren't|not) cast this way)? on the bottom of (?:your|their|that) library in a random order)$";
  if(q=t.match(new RegExp('^(.+?)'+END,'i'))){t=q[1];rest='b'}
  else if(q=t.match(/^(.+?)\. (?:if you don't(?: cast that card this way)?|otherwise), put (?:that card|it) into your hand$/i)){t=q[1];rest='h'}
  else if(S==='reveal')return null;
  if(q=t.match(/^until end of turn, (you may cast that card without paying its mana cost)$/i)){mode='t';t=q[1]}
  else if(q=t.match(/^you may (?:cast|play) (?:that card|it) this turn$/i)){mode='p';t='you may cast it without paying its mana cost'}
  if(mode&&rest==='h')return null;
  if(who==='O'&&/^you may cast any number of spells from among those (?:nonland )?cards without paying their mana costs$/i.test(t))t='you may cast it without paying its mana cost';
  else if(who==='O')return null;
  if(q=t.match(/^(.+? without paying its mana cost) if it's a spell with mana value less than or equal to ~'s power$/i)){t=q[1];cond='leop'}
  if(q=t.match(/^(.+? without paying its mana cost) if (?:the spell's|that spell's|its) mana value is (.+)$/i)){
    t=q[1];let z;
    if(z=q[2].match(/^(\d+) or less$/))cond='le'+z[1];
    else if(z=q[2].match(/^less than (or equal to )?the number of (.+)$/i)){const n=lcount('the number of '+z[2]);if(!n||/[!:;,]/.test(n))return null;cond=(z[1]?'le':'lt')+n}
    else if(z=q[2].match(/^less than (or equal to )?the amount of life you gained this turn$/i))cond=(z[1]?'le':'lt')+'lg'
    else return null}
  if(!new RegExp('^you may '+free+' without paying its mana cost$','i').test(t))return null;
  if(/play that card/i.test(t))return null;
  return[['xfc',who,F.flt+(/lesser/.test(m[4]||'')?'~lt':''),rest,cond,mode].join(',').replace(/,+$/,'')];
}
/* "BLOCKER can't block ATTACKER" (nbk, request 195): as a static ability (l=true) and for one turn */
function lnbk(s0,stat){
  let s=s0.trim().replace(/\.$/,'').replace(/’/g,"'"),m;
  if(!/\bcan't (?:be blocked|block)\b/.test(s)||/unless|as long as|\bif\b|more creatures|more than one|"|whenever/i.test(s))return null;
  const bad=x=>/[!:;,#@~]|caepl/.test(x),kind=t=>{ // filter of a group of creatures
    const F=[];
    for(let w of t.replace(/^all /i,'').replace(/^creatures with (\w+) or (\w+)$/i,'creatures with $1, creatures with $2').split(/ and\/or |, or |, | or (?=\w+ creatures|[A-Z])| and (?=\w+ creatures)|, (?=creatures with)/)){
      const q=lnp(w);if(!q||q.other||!q.flt||q.ts!=='c'||q.who!=='A'||bad(q.flt)||q.flt.includes('/'))return null;F.push(q.flt)}
    return F.join('/')};
  const less=t=>{const q=t.match(/^creatures with (less|greater) power$/i)||t.match(/^creatures with power (less|greater) than (~|its|enchanted creature|equipped creature)'?s? ?(?:power)?$/i);return q?(q[1]==='less'?'<':'>')+(/enchanted|equipped/i.test(q[2]||'')?'E':'S'):null};
  // [spec, side, target filter, target side]
  const who=t=>{let q;
    if(t==='~')return['S',''];
    if(/^(?:enchanted|equipped) creature$/i.test(t))return stat?['E','']:null;
    if(/^(?:it|that creature)$/i.test(t))return stat?null:['Z',''];
    if(/^creatures$/i.test(t))return['',''];
    if(/^creatures your opponents control without flying or reach$/i.test(t))return['Creature.nofly.nkwR','O'];
    if(q=less(t))return[q,''];
    if(q=t.match(/^creatures with power less than the number of (.+)$/i)){const n=lcount('the number of '+q[1]);return n&&!bad(n)?['<#'+n,'']:null}
    if(/^target /i.test(t)){q=stat?null:lnp(t);return q&&!q.other&&q.ts==='c'&&!bad(q.flt||'')?['T','',q.flt==='Creature'?'':q.flt||'',q.who==='Y'?'Y':q.who==='O'?'O':'']:null}
    if(!/(?:creatures|s|Fish|Kithkin|Merfolk)(?: you control| your opponents control| with .+| without .+)*$/.test(t))return null;
    const side=/ you control\b/i.test(t)?'Y':/ your opponents control\b/i.test(t)?'O':'',f=kind(t.replace(/ (?:you|your opponents) control\b/i,''));
    return f==null?null:[f==='Creature'?'':f,side]};
  const out=(b,a)=>{if(!b||!a||b[0]==='T'||b[0]==='Z')return null;return[['nbk',b[0],a[0],b[1],a[1],a[2]||'',a[3]||''].join(',').replace(/,+$/,'')]};
  const turn=stat?'':'(?: this turn)?';
  if(!stat){if(!/ this turn\b/.test(s))return null;s=s.replace(/ this turn\b/,'')}
  if(m=s.match(/^(.+?) can't be blocked (except )?by (.+)$/i)){const b=less(m[3])||kind(m[3]);if(b==null||m[2]&&/^[<>]/.test(b))return null;return out([(m[2]?'^':'')+b,''],who(m[1]))}
  if(m=s.match(/^(.+?) can't block or be blocked by (.+)$/i)){const b=kind(m[2]),w=who(m[1]);return b&&w&&w[0]!=='T'?[...out([b,''],w),...out(w,[b,''])]:null}
  if(m=s.match(/^(.+?) can't block(?: (.+))?$/i)){
    const b=who(m[1]),a=m[2]?who(m[2]):['',''];if(!b||!a||a[0]==='T'||a[0]==='E'&&b[0]==='E')return null;
    // "~ can't block", "creatures [of a kind] can't block this turn" and "power N or greater" have their own forms
    if(!m[2]&&(b[0]==='S'||b[0]==='E'||b[0]===''||!stat&&!/^[<>]/.test(b[0])&&!b[1])||stat&&b[0]==='S'&&/^Creature\.pw\d+$/.test(a[0])&&!a[1])return!m[2]&&!stat&&b[0]&&!/^[SEZT]$/.test(b[0])?["nbA,A,"+b[0]]:null;
    return out(b,a)}
  return null;
}
/* "Exile the top N cards of a library. You may play them …" (xpl, im, xcn; requests 193 and 194). The whole text of an effect */
/* Looking at the top cards of a library (ltk, lt1; request 197). The whole text of an effect. */
function llook(t0){
  const r=llook1(t0);if(r)return r;
  const m=t0.trim().match(/^(.+?\.) ((?!you may|if|put|then|until|those|that|when|exile|reveal|it )[A-Z][^."]+\.?)$/i),h=m&&llook1(m[1]);
  if(h){const q=leff(m[2]);if(q.ok&&!q.pay&&!q.cnd)return[...h,...q.fx]}
  return null;
}
function llook1(t0){
  const s=t0.trim().replace(/\s+/g,' ').replace(/’/g,"'").replace(/\.$/,'')+'.';let m;
  if(m=s.match(/^look at the top card of your library\. (?:if it's an? ([^,.]+?) card, )?you may (reveal it and put it into your hand|put (?:it|that card) onto the battlefield( tapped)?|cast it without paying its mana cost(?: if it's an? ([^,.]+?) spell)?)\.(?: if you don't(?: put (?:it|the card|that card) (?:into your hand|onto the battlefield))?, (put it into your hand|you may put (?:it|that card) into your graveyard|you may put (?:it|that card) on the bottom of your library)\.)?$/i)){
    const w=m[1]||m[4]||'',act=/^reveal/i.test(m[2])?'h':/^cast/i.test(m[2])?'c':m[3]?'t':'b';
    const flt=lookFlt(w);if(w&&!flt||!m[5]&&act!=='c')return null; // without a second choice: dg
    return['lt1,'+flt+','+act+(m[5]?','+(/hand/i.test(m[5])?'h':/graveyard/i.test(m[5])?'g':'b'):'')]}
  if(m=s.match(/^look at the top card of your library\. you may reveal that card\. if an? ([^,.]+?) card(?: with mana value (\d+) or greater)? is revealed this way, transform ~\.$/i)){const flt=lookFlt(m[1]);return flt?['lt1,'+flt.split('/').map(x=>x+(m[2]?'.mv'+m[2]:'')).join('/')+',r']:null}
  if(m=s.match(/^look at the top (\w+) cards of your library\. you may cast (?:a|an) (?:([^,.]+?) )?spell(?: with mana value (\d+) or less)? from among them without paying its mana cost\. put the rest on the bottom of your library in (?:a random|any) order\.$/i)){
    const n=LN[m[1].toLowerCase()],flt=m[2]?lookFlt(m[2]):'nonLand';return n&&flt?[`dg,${n},1,cast,bot,${m[3]?flt.split('/').map(x=>x+'.lt'+(+m[3]+1)).join('/'):flt}`]:null}
  if(!(m=s.match(/^look at the top (?:(\w+) cards|card) of (your|target player's|target opponent's|that player's|defending player's|each player's|each opponent's) library(,|\.)(?: (.+))?$/i)))return null;
  const n=m[1]?LN[m[1].toLowerCase()]:'1',who={your:'Y',"target player's":'T',"target opponent's":'To',"that player's":'X',"defending player's":'F',"each player's":'A',"each opponent's":'O'}[m[2].toLowerCase()],b=(m[4]||'').replace(/\.$/,'').trim();
  if(!n)return null;
  const lib='(?:your|that|their|the|that player\'s) library',rest=`(?:,? (?:and|then|and then) (?:put )?the (?:rest|other) (?:back )?(?:on top of ${lib} )?(?:in any order|on top of ${lib}))?`,is=re=>new RegExp('^'+re+'$','i').test(b);
  const gy='(?:your|their|that player\'s) graveyard',one='one of (?:them|those cards)',out=h=>['ltk,'+[who,n,h].join(',')];
  if(!b)return m[3]==='.'?out('see'):null;
  if(is('then put them back in any order'))return who==='Y'?null:out('o'); // your own: w,N,o
  if(is(`then put them back in any order\\. you may have that player shuffle(?: that library)?`))return out('o+s');
  if(is('you may then have that player shuffle(?: that library)?'))return out('see+s');
  if(n==='1'&&is(`you may put that card into ${gy}`))return out('g?');
  if(n==='1'&&is(`(?:if you do, )?you may put that card on the bottom of ${lib}`))return out('b?');
  if(is(`put ${one} into ${gy}${rest}`))return out('g1');
  if(is(`(?:then )?exile ${one}${rest}`))return out('x1');
  if(is(`(?:then )?exile any number of (?:them|those cards)${rest}`))return out('x*');
  if(is(`put any number of them on the bottom of ${lib} in any order and the rest on top of ${lib} in any order`))return out('b*');
  if(is(`you may put one of those cards(?: back)? on top of your library\\. put the rest into your graveyard`))return out('kg');
  if(is(`you may put one of those cards(?: back)? on top of your library\\. put the rest on the bottom of your library in a random order`))return out('kb');
  return null;
}
function lookFlt(w){
  if(!w)return'';
  if(/^permanent$/i.test(w))return'perm';
  const q=lnp(w+' card');return q&&q.flt&&q.flt!=='caepl'&&!/[!:;,]/.test(q.flt)?q.flt:null;
}
function lcoin(t0){
  const COIN='flip a coin until you lose a flip|flip (?:a|two|three|four|five|x) coins?|clash with (?:an opponent|defending player)';
  const t=t0.trim().replace(/\s+/g,' ').replace(/’/g,"'"),m=t.match(new RegExp('^(?:(.+?)(?:\\. (?:Then )?|,? then |,? and ))?(you may )?('+COIN+')(?:\\.|$|(?:, then|\\. Then) )(.*)$','i'));
  if(!m||m[1]&&m[2]||m[1]&&/\b(?:if|when|whenever|you may|unless|choose|until|for each|at the beginning)\b/i.test(m[1].replace(/\buntil end of turn\b/gi,'')))return null;
  const how=m[3].toLowerCase(),heads=/comes? up (?:heads|tails)/i.test(m[4]),out=[];
  let pre='';
  if(m[1]){pre=m[1][0].toUpperCase()+m[1].slice(1)+'.';const r=leff(pre);if(!r.ok||r.pay||r.cnd)return null;out.push(...r.fx)}
  const before=out.length;
  if(/^clash/.test(how))out.push(/opponent/.test(how)?'cla,O':'cla');
  else out.push(('coin,'+(/until/.test(how)?'u':/^flip a /.test(how)?'':LN[how.split(' ')[1]]||how.split(' ')[1])+','+(heads?'h':'')).replace(/,+$/,''));
  // an effect behind the flip; pronouns may point to what stands before it
  const eff=(s,scale)=>{
    s=s.trim().replace(/\b(gets) an additional /i,'$1 ').replace(/\.?$/,'.');if(!pre)s=s.replace(/^it deals /i,'~ deals ');s=s[0].toUpperCase()+s.slice(1);
    if(/^you may /i.test(s)||/\b(?:that player|this process|flips?|clash|instead|the chosen)\b/i.test(s)||/\bif\b/i.test(s))return null;
    const that=/\b(?:that|those|its?|they|their|them)\b/i.test(s.replace(/\bits owner's hand\b|\bthat(?:'s| are) tapped and attacking\b/i,'').replace(/~[^.]*\bits?\b/i,''));
    let r;
    if(that&&pre){r=leff(pre+' '+s);if(!r.ok||r.pay||r.cnd||r.fx.slice(0,before).join(';')!==out.slice(0,before).join(';'))return null;r=r.fx.slice(before)}
    else{if(that)return null;r=leff(s);if(!r.ok||r.pay||r.cnd)return null;r=r.fx}
    if(!r.length||/^add\b/i.test(s)||r.some(x=>/^[!?]|^M,/.test(x)||/:/.test(x)&&!/^O,/.test(x)))return null;
    if(scale){if(r.length!==1||!/^(?:O|D|P|ct|H|L|et),1,|^et(?:,|$)/.test(r[0]))return null;r=[/^et/.test(r[0])?null:r[0].replace(/^(\w+),1,/,'$1,'+scale+',')];if(!r[0])return null}
    return r};
  let last=null;
  for(const s of m[4].trim().split(/(?<=\.)\s+/)){
    if(!s.trim())continue;
    let k,c,body,scale='';
    if(k=s.match(/^(?:If|When) you win(?: the flip| the clash)?, (.+)$/i)){if(/^When/i.test(s)&&/target/.test(s))return null;c='won';body=k[1]}
    else if(k=s.match(/^If you lose the flip, (.+)$/i)){c='lost';body=k[1]}
    else if(k=s.match(/^If (?:it comes|the coin comes|both coins come) up (heads|tails), (.+)$/i)){c=k[1]==='heads'?'won':'lost';body=k[2]}
    else if(k=s.match(/^Otherwise, (.+)$/i)){if(last!=='won')return null;c='^won';body=k[1]}
    else if(k=s.match(/^For each flip you (win|won|lose|lost), (.+)$/i)){scale=/^w/i.test(k[1])?'fwn':'fln';body=k[2]}
    else if(k=s.match(/^(.+?) for each flip you (won|lost)\.$/i)){scale=k[2]==='won'?'fwn':'fln';body=k[1]}
    else{if(/^(?:it|they|that|those|repeat|you may)\b/i.test(s))return null;body=s}
    if(c&&/until|two|three|four|five| x /.test(how)&&!/both coins/i.test(s))return null;
    last=c||null;
    const r=eff(body,scale);if(!r)return null;
    out.push(...r.map(x=>c?'?>'+c+':'+x:x));
  }
  return{fx:out,pay:m[2]?'~|':''};
}
/* Dice (request 210): "Roll a d20." with a table (the rows are joined to the line before as "⟦1!9⟧ text"), "where X is the
   result", "If the result is 3 or less, …". → {fx,pay} or null. The die is an instruction of its own; what depends on it
   has the condition ?>roll!A!B, read on resolution. */
const DIE="(?:a|an|two|three|four|x) (?:d\\d+|(?:four|six|eight|ten|twelve|twenty|\\d+)-sided (?:die|dice))",FACES={four:4,six:6,eight:8,ten:10,twelve:12,twenty:20};
function lroll(t0){
  const t=t0.trim().replace(/\s+/g,' ').replace(/’/g,"'");
  const m=t.match(new RegExp('^(?:(.+?)(?:\\. (?:then )?|,? then |,? and ))?(you may )?roll ('+DIE+')( and choose one result| and ignore the (?:lower|lowest) roll)?(?: and (add|subtract) ([^.⟦]+?))?(?:\\.|,? then |(?= ?⟦)|$)(.*)$','i'));
  if(!m||m[1]&&(m[2]||/\b(?:if|when|whenever|you may|unless|choose|for each|at the beginning)\b|⟦|\broll/i.test(m[1]))||/\broll/i.test(m[7].replace(/\bif you roll(?:ed)? (?:a|an) (?=\d)/gi,'')))return null;
  const how=m[3].toLowerCase(),cnt=how.split(' ')[0],faces=(how.match(/d(\d+)/)||[])[1]||FACES[how.match(/(\w+)-sided/)[1]]||how.match(/(\d+)-sided/)[1],out=[];
  let pre='',add='';
  if(m[1]){pre=m[1][0].toUpperCase()+m[1].slice(1)+'.';const r=leff(pre);if(!r.ok||r.pay||r.cnd||!r.fx.length)return null;out.push(...r.fx)}
  if(m[5]){add=lcount(m[6]);if(!add||/[,!]/.test(add))return null;if(/^s/i.test(m[5]))add='-'+add}
  const mode=!m[4]?'':/choose/i.test(m[4])?'c':'h';
  if(mode==='c'&&cnt!=='two')return null;
  out.push(`die,${faces},${/^an?$/.test(cnt)?'1':ln(cnt)},${mode},${add}`.replace(/(?:,1)?,*$/,''));
  let last=null,prev='',tok=null;
  const eff=s=>{
    s=s.trim().replace(/\.?$/,'.');
    // "Create two of those tokens": the token of the row before
    const k=tok=s.match(/\bCreate an? ([^.]+?) creature token( with [^.]+)?\./i)||tok;
    s=s.replace(/^Create (two|three|four|five) of those tokens\.$/i,(x,n)=>k?`Create ${n} ${k[1]} creature tokens${k[2]||''}.`:x);
    prev=s;
    s=s.replace(/\bthat much (life|damage)\b/i,(x,w)=>`X ${w}`).replace(/^(.*\bX (?:life|damage)\b.*)\.$/,(x,b)=>/where X is/.test(b)||!/that much/i.test(prev)?x:b+', where X is the result.');
    if(!pre)s=s.replace(/^it (gets|gains|deals|enters)\b/i,'~ $1');
    s=s.replace(/^you create /i,'Create ').replace(/^create a number of (.+? tokens? with [a-z, ]+?) equal to (.+?)\.$/i,'Create X $1, where X is $2.').replace(/^put a number of (.+? counters? on (?:~|it)) equal to (.+?)\.$/i,(x,b,c)=>`Put X ${pre?b:b.replace(/\bit$/,'~')}, where X is ${c}.`);
    s=s.replace(/\b(gets) an additional /i,'$1 ');s=s[0].toUpperCase()+s.slice(1);
    if(/^you may /i.test(s)||/\b(?:this process|instead|the chosen|this way)\b/i.test(s)||/\bif\b/i.test(s))return null;
    if(/\b(?:that|those|they|them|their)\b/i.test(s.replace(/\bthat result\b|\bthose results\b|\bthat(?:'s| are) (?:tapped and attacking|a copy)\b|\b(?:they|their) controls?\b|\beach (?:player|opponent)\b[^.]*\btheir\b/gi,'')))return null;
    const r=leff(s);
    if(!r.ok||r.pay||r.cnd||!r.fx.length||/^add\b/i.test(s)||r.fx.some(x=>/^[!?]|^M,/.test(x)||/:/.test(x)&&!/^O,/.test(x)))return null;
    return r.fx};
  const put=(c,body)=>{const L=[];for(const s of [body])if(s.trim()){const r=eff(s);if(!r)return false;L.push(...r)}if(!L.length)return false;out.push(...L.map(x=>c?'?>'+c+':'+x:x));return true};
  const [plain,...rows]=m[7].trim().split(/ ?⟦/);
  for(const row of rows){const q=row.match(/^(\d+)!(\d*|\+)⟧ (.+)$/);if(!q)return null;const to=q[2]==='+'?'':q[2]||q[1];
    if(!put(`roll!${q[1]}${to?'!'+to:''}`,q[3]))return null}
  if(rows.length&&plain.trim())return null;
  for(const s of plain.trim().split(/(?<=\.)\s+/)){
    if(!s.trim())continue;
    let k,c='',body=s;
    if(k=s.match(/^(?:If the result is|If you roll(?:ed)? an?|On an?) (\d+)(?: or (\d+)|( or (?:less|lower|fewer))|( or (?:greater|higher|more)))?, (.+)$/i)){
      if(k[2]&&+k[2]!==+k[1]+1)return null;
      c=k[3]?`roll!!${k[1]}`:k[4]?`roll!${k[1]}`:`roll!${k[1]}!${k[2]||k[1]}`;body=k[5];last=c}
    else if(k=s.match(/^Otherwise, (.+)$/i)){if(!last)return null;c='^'+last;body=k[1]}
    else last=null;
    if(/^then /i.test(body))body=body.slice(5);
    if(!put(c,body))return null}
  if(out.at(-1).startsWith('die,')&&t.length>60)return null;
  return{fx:out,pay:m[2]?'~|':''};
}
function lxpl(t0){
  // "Each opponent exiles the top card of their library", nothing more: like milling, into exile
  const e=t0.trim().match(/^(each opponent|each player|that player|target opponent|target player|defending player) exiles the top (?:(\w+) cards|card) of their library\.?$/i);
  if(e){const n=e[2]?LN[e[2].toLowerCase()]:'1';return n&&n!=='x'?['I,'+n+','+({'each opponent':'O','each player':'A','that player':'X','target opponent':'To','target player':'T','defending player':'F'})[e[1].toLowerCase()]+',x']:null}
  let r=lxpl1(t0);if(r)return r;
  // "…. Lands you control don't untap during your next untap step": one more sentence that stands on its own
  const m=t0.trim().match(/^(.+?\.) ((?!you may|if|put|then|until|mana of|those|that|when|at the|for|this ability|it )[A-Z][^."]+\.?)$/i);
  if(m&&(r=lxpl1(m[1]))){const q=leff(m[2]);if(q.ok&&!q.pay&&!q.cnd)return[...r,...q.fx]}
  return null;
}
function lxpl1(t0){
  if(!/\bexiles?\b[\s\S]*\bmay (?:look at and )?(?:play|cast)\b/i.test(t0)||!/\blibrar/i.test(t0))return null;
  let s=t0.trim().replace(/\s+/g,' ').replace(/’/g,"'").replace(/\.$/,'')+'.',m,x=null,pre=[],until=null,opts='',pick='',flt='',rest='',life=false;
  const NUM='(cards?|(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|x|that many) cards)',W="(your|that player's|target opponent's|target player's|defending player's|its owner's|their|each player's|each opponent's)";
  s=s.replace(/, where X is the amount of damage dealt(?=\.)/i,m=>{x='@';return''});
  if(m=s.match(/,? where X is ([^.]+?)(?=\.)/i)){
    x=/^one plus (.+)$/i.test(m[1])?null:lcount(m[1]);if(!x||/[;:,]/.test(x))return null;s=s.replace(m[0],'')}
  // something else first ("create a Treasure token, then exile …")
  if(m=s.match(/^((?!exile|look at|shuffle|target|that player|each)[^."]+?)(?:, then |\. Then |\. | and )((?:exile|look at) the top .+)$/i)){
    if(/^(?:you may|if|when|whenever|choose|until|for each|at the|reveal)\b/i.test(m[1]))return null;
    const r=leff(m[1]+'.');if(!r.ok||r.pay||r.cnd)return null;pre=r.fx;s=m[2]}
  if(m=s.match(/^(?:you )?shuffle your library,? then /i)){opts+='s';s=s.slice(m[0].length).replace(/^(exile the top (?:card|\w+ cards))(?! of)/i,'$1 of your library')}
  let who,n,q;
  const amount=w=>{const k=/^cards?$/i.test(w)?'1':LN[w.toLowerCase().replace(/ cards$/,'')];return k==='x'&&x?(x+=' ',x.trim()):k};
  if(m=s.match(new RegExp('^(exile|look at) (?:the top '+NUM+'|(that many) cards from the top) of '+W+' library( face down)?','i'))){
    who={your:'Y',"that player's":'X',"target opponent's":'To',"target player's":'T',"defending player's":'F',"each player's":'A',"each opponent's":'O'}[m[4].toLowerCase()];
    n=amount(m[2]||m[3]);q=/look/i.test(m[1])}
  else if(m=s.match(new RegExp('^(that player|target opponent|target player|each opponent|each player|defending player|you) exiles? the top '+NUM+' of (?:their|your) library( face down)?','i'))){
    who={'that player':'X','target opponent':'To','target player':'T','each opponent':'O','each player':'A','defending player':'F',you:'Y'}[m[1].toLowerCase()];n=amount(m[2]);m[5]=m[3]}
  else return null;
  if(!who||!n||m[5]&&q)return null;
  if(m[5])opts+='d';
  if(x&&!/ $/.test(x)&&!/\bX\b/.test(s))return null;
  s=s.slice(m[0].length).replace(/^\. /,'. ');
  const F=(k,mv)=>{const f=lnp(k.replace(/^an? /,'').replace(/ and\/or | and /g,' or ')+(mv||''));return f&&!f.other&&f.flt!=null&&!/[!:;,#@~]|caepl/.test(f.flt)?f.flt:null};
  const CARD="(?:them|it|that card|those cards|the exiled cards?)",LIB='(?:of (?:your|that|their|that player\'s) library )?';
  if(q){ // look at them, exile some
    if(m=s.match(/^(?:, then| and) exile (?:it|them) face down/i)){opts+='d';s=s.slice(m[0].length)}
    else if(m=s.match(new RegExp("^(?:, | and |\\. )(you may )?exile (up to )?(one|two|an?) (?:of (?:them|those cards)|((?:[\\w,-]+ )+?)card(?: from among them)?)( face down)?(?:, then|\\.| and)(?: then)? put the rest on the bottom "+LIB+"in (?:a random|any) order",'i'))){
      const f=m[4]?F(m[4]+'card'):'';if(f==null)return null;
      pick='k'+(m[1]||m[2]?'0':'')+LN[m[3].toLowerCase()]+'b';flt=f;if(m[5])opts+='d';s=s.slice(m[0].length)}
    else if(m=s.match(/^, exile one of them( face down)?, then put the rest into their graveyard/i)){pick='k1g';if(m[1])opts+='d';s=s.slice(m[0].length)}
    else return null}
  else if(m=s.match(/^(?:, then|\. (?:Then )?) ?choose one of them/i)){pick='c1';s=s.slice(m[0].length)}
  // any mana
  const MANA=/(?:, and|\.|,| and) (?:if you (?:do|cast a spell this way), )?(?:you may spend mana as though it were mana of any (?:color|type) to cast (?:it|them|that spell|those spells|spells this way|that card|the exiled cards?|(?:the )?spells?)|mana of any type can be spent to cast (?:it|them|that spell|those spells|spells this way|that card|the spells?))(?=\.|$)/i;
  if(m=s.match(MANA)){opts+='a';s=s.replace(m[0],'')}
  s=s.replace(/^\. /,'').replace(/^, /,'').replace(/^(?:then|and) /i,'');
  s=s.replace(/you may look at (?:that card|those cards|it|them) for as long as (?:it|they) remains? exiled(?:\. |,? and )/i,'').replace(/^you may look at and /i,'you may ').replace(/^((?:it|that card|if)[^,]+, )?you may look at and /i,'$1you may ');
  // what isn't cast right away
  if(m=s.match(/^(.+?)\. (?:Then )?(?:that player )?puts? (?:the rest|all cards exiled this way that weren't cast|the exiled cards (?:that weren't|not) cast this way|the rest of the exiled cards|(?:the )?exiled cards that weren't cast this way) (on the bottom of (?:your|their) library in a random order|into your (?:graveyard|hand))\.$/i)){rest=/bottom/.test(m[2])?'b':/hand/.test(m[2])?'h':'g';s=m[1]+'.'}
  const ONLY=m=s.match(/^if it's an? ([^,]+?) card, (you may .+)$/i);if(ONLY){flt=F(m[1]+' card');if(flt==null||pick)return null;s=m[2]}
  if(m=s.match(/^(.+?)\. If you cast a spell this way, pay life equal to (?:its|that spell's) mana value rather than pay(?:ing)? its mana cost\.$/i)){life=true;s=m[1]+'.'}
  if(m=s.match(/^(.+? you may cast (?:it|that card)|you may cast (?:it|that card)(?: this turn)?) if it's an? ([^,.]+?) spell\.$/i)){if(flt||pick)return null;flt=F(m[2]+' card');if(flt==null)return null;s=m[1]+'.'}
  const DURS=[['0','this turn|until end of turn'],['n','until (?:the )?end of your next turn'],['z','until your next end step'],['u','until your next turn|until the beginning of your next upkeep'],['d','during your next turn'],['w','for as long as you control ~'],['b','for as long as ~ remains on the battlefield'],['*','for as long as (?:it|they|that card|those cards) remains? exiled']];
  for(const [k,r] of DURS){
    if(m=s.match(new RegExp('^(?:'+r+'), (you may .+)$','i'))){until=k;s=m[1];break}
    if(m=s.match(new RegExp('^(you may .+?) (?:'+r+')( without paying (?:its|their) mana costs?)?\\.$','i'))){until=k;s=m[1]+(m[2]||'')+'.';break}}
  let free=false;if(m=s.match(/^(.+) without paying (?:its|their) mana costs?\.$/i)){free=true;s=m[1]+'.'}
  if(!(m=s.match(/^you may (.+)\.$/i)))return null;
  s=m[1];let one=false,cap='',most='',play=false,k;
  if(m=s.match(new RegExp('^(play|cast) '+CARD+'$','i')))play=/play/i.test(m[1]);
  else if(m=s.match(/^(play|cast) one of (?:them|those cards)$/i)){one=true;play=/play/i.test(m[1])}
  else if(/^play lands and cast spells from among (?:them|those cards|those exiled cards|the exiled cards|cards exiled this way|the cards exiled this way)$/i.test(s))play=true;
  else if(m=s.match(/^cast (?:(any number of|up to two|up to three|an?|one) )?((?:[\w,/-]+ )*?)spells?((?: with mana value (?:\d+|X) or less)?) from among (?:them|those cards|those exiled cards|the exiled cards|(?:the )?cards exiled this way)$/i)){
    most=/^(an?|one)$/i.test(m[1]||'')?'1':/two/i.test(m[1]||'')?'2':/three/i.test(m[1]||'')?'3':'';one=most==='1';
    if(m[2].trim()){if(flt)return null;flt=F(m[2]+'card');if(flt==null)return null}
    if(k=m[3].match(/value (\d+|X) or/i)){if(until!=null&&!free||!/^\d/.test(k[1])&&until!=null)return null;cap='le'+(/x/i.test(k[1])?(x?x.trim():'x'):k[1])}
  }
  else return null;
  if(cap&&until!=null)return null;
  const out=[];n=(''+n).trim();
  if(until==null){ // right away
    if(!free||opts.includes('a')||play)return null;
    if(pick){if(!/^k0?1b$/.test(pick)||rest||!/^cast /i.test(s)||/from among|one of/.test(s))return null;return[...pre,['xpl',who,n,pick,flt||'nonLand','c',opts].join(',').replace(/,+$/,'')]}
    if(life)return null;
    if(/^(?:them|those cards|the exiled cards)$/i.test(s.replace(/^cast /i,''))||!/from among|one of/.test(s)&&n!=='1')return null;
    if(!/from among/.test(s))most='1';
    if(most&&+most>1&&!/^\d+$/.test(most))return null;
    out.push(['xcn',(opts.includes('s')?'s':'')+who,n,flt,most,cap,rest].join(',').replace(/,+$/,''));
  }else{
    if(rest)return null;
    if(free&&!play&&!flt)flt='nonLand';
    if(!play&&!flt)flt='nonLand';
    if(pick&&flt&&flt!=='nonLand'&&play)return null; // "exile an artifact card … play it": a land could be meant
    if(most==='2'||most==='3')return null;
    if(life){if(free||opts.includes('a'))return null;opts+='l'}
    if(free)opts+='f';if(one)opts+='o';
    if(who==='Y'&&!pick&&!opts&&/^[0nz]$/.test(until))out.push(('im,'+n+','+flt+','+({n:'n',z:'e'}[until]||'')).replace(/,+$/,''));
    else out.push(['xpl',who,n,pick,flt,until,[...opts].sort().join('')].join(',').replace(/,+$/,''));
  }
  return[...pre,...out];
}
// What holds for a player for a while (pst) and life totals that become a number (lse, lsx)
function lpst(s0){
  let s=s0.trim().replace(/\.$/,'').replace(/^then /i,'').toLowerCase().replace(/’/g,"'"),m;
  const until=/^until your next turn, |,? until your next turn$/;
  if(until.test(s)){
    const F={'your life total can\'t change':'l','you gain protection from everything':'e','you gain hexproof':'h'},P=s.replace(until,'').split(' and ');
    return P.every(x=>F[x])?`pst,Y,${P.map(x=>F[x]).join('')},n`:null;
  }
  if(s==='you gain hexproof until end of turn')return'pst,Y,h';
  if(m=s.match(/^(players|your opponents) can't gain life this turn$/))return`pst,${m[1]==='players'?'A':'O'},z`;
  if(m=s.match(/^(target player|target opponent) can't gain life this turn$/))return`pst,${m[1]==='target player'?'T':'To'},z`;
  if(s==='that player can\'t gain life for the rest of the game')return'pst,X,z,r';
  if(s==="players can't lose life this turn and players can't lose the game or win the game this turn")return'pst,A,ng';
  if(s==="you can't lose the game this turn and your opponents can't win the game this turn")return'pst,Y,g';
  if(s==='until end of turn, damage that would reduce your life total to less than 1 reduces it to 1 instead')return'pst,Y,m';
  if(m=s.match(/^(that player|target player|target opponent|each opponent) loses the game$/))return`lsg,${{'that player':'X','target player':'T','target opponent':'To'}[m[1]]||'O'}`;
  if(m=s0.trim().replace(/\.$/,'').match(/^each opponent who (doesn't control|controls) (.+) loses the game$/i)){const x=lnp(m[2]);return x&&!x.other&&!x.who&&!/[,;:]/.test(x.flt)?`lsg,O,${/n't/.test(m[1])?'^':''}${x.flt}`:null}
  if(s==='exchange life totals with target opponent')return'lsx,To';
  if(m=s.match(/^double (your|target player's) life total$/))return`lse,${m[1]==='your'?'Y':'T'},each:lifeTotal*2`;
  if(m=s.match(/^(your|each player's|each opponent's|target player's|target opponent's) life total becomes (?:equal to )?(.+)$/)){
    const w={your:'Y',"each player's":'A',"each opponent's":'O',"target player's":'T',"target opponent's":'To'}[m[1]],v=m[2];
    if(/^\d+$/.test(v))return`lse,${w},${v}`;
    if(/^(your|their|that player's|its) starting life total$/.test(v))return`lse,${w},lifeStart`;
    if(m[1]==='each player\'s'&&/^the (highest|lowest) life total among all players$/.test(v))return`lse,A,${/highest/.test(v)?'lifeMax':'lifeMin'}`;
    const each=/ they control$/.test(v)&&/^[AO]$/.test(w),k=/^the (?:number of|total) /.test(v)&&!(/ they control/.test(v)&&!each)&&lcount(s0.trim().replace(/\.$/,'').slice(-v.length).replace(/they control$/i,'you control'));
    return k&&!/[,;:]/.test(k)?`lse,${w},${each?'each:':''}${k}`:null;
  }
  if(m=s0.trim().replace(/\.$/,'').match(/^count (the number of .+)\. your life total becomes that number$/i)){const k=lcount(m[1]);return k&&!/[,;:]/.test(k)?`lse,Y,${k}`:null}
  return null;
}
// "Choose target creature. When that creature dies this turn, EFFECT": the target and dtd with the effects, @ for their commas
function ldies(s){
  let m=s.match(/^(.+?)\. When (?:that|the) creature (dies|leaves the battlefield) this turn, (.+)$/i),first,mode='d',rest;
  if(m){
    mode=/^l/i.test(m[2])?'l':'d';rest=m[3];
    const c=m[1].match(/^choose (target [^.]+)$/i);
    if(c)first=laim(c[1]);
    else{const r=leff(m[1]+'.');first=r.ok&&!r.pay&&!r.cnd?r.fx:null;
      if(first&&(!/\btarget creature\b|\btarget [^.]*\bcreature\b/i.test(m[1])||(m[1].match(/\btarget\b/gi)||[]).length!==1||/^!|\?/.test(first[0])))first=null}
  }else if(m=s.match(/^When (target creature(?: you control| an opponent controls)?) dies this turn, (.+)$/i)){first=laim(m[1]);rest=m[2]}
  if(!m||!first||/\. target |\btarget creature you control fights/i.test(rest))return null;
  rest=rest.replace(/^return that card\b/i,'return it').replace(/\bthe creature's controller\b/i,"that creature's controller");
  {const y=rest.replace(/\.$/,'').toLowerCase(),k=/^exile (?:it|that card|the creature)$/.test(y)?'gyx@J':y==="exile all cards from its controller's graveyard"?'gyx@X':null;if(k)return[...first,`dtd,${mode},${k}`]}
  const r=learn({n:'Zz Delayed',cost:'',t:'Enchantment',pt:'',o:'Whenever another creature dies, '+rest.replace(/^you may /i,'you may ')+(/\.$/.test(rest)?'':'.')}),P='dA=Creature:';
  if(r.kw||!r.fx.length||[].concat(r.un||[]).length||r.fx.some(x=>!x.startsWith(P)||/^!*\?|@/.test(x.slice(P.length))))return null;
  return[...first,`dtd,${mode},${r.fx.map(x=>x.slice(P.length).replace(/,/g,'@')).join()}`];
}
// a target that nothing is done to yet
function laim(t){
  const q=lnp(t.replace(/^target /i,''));
  if(!q||q.ts!=='c'||q.other||/[!:;,?@~#]/.test(q.flt))return null;
  const F=[q.flt==='Creature'?'':q.flt,q.who==='Y'?'mine':q.who==='O'?'opp':''].filter(Boolean).join('.');
  return[`p,0,0,,,${F?(/Creature/.test(F)?F:'Creature.'+F):''}`.replace(/,+$/,',')];
}
function lphE(s0,X){
  const s=s0.trim().replace(/\.$/,'').replace(/^then /i,'');let m,q;
  const flat=q=>/^(Creature|Artifact|Enchantment|Planeswalker|Land|\/)*$/.test(q.flt)?'':q.flt,ok=q=>q&&!/[!:;,?@~#]/.test(q.flt),one=(t,re)=>{const r=lcl0(t,X);return r?.length===1&&re.test(r[0])?r:null};
  // "add {R}{R}{G}. Until end of turn, you don't lose this mana as steps and phases end": the k flag on the mana
  if(m=s.match(/^(add .+?)\. until end of turn, you don't lose this mana as steps and phases end$/i)){
    let r;
    if(q=m[1].match(/^add ((?:\{[WUBRGC]\})+)$/i))r=['amn,'+q[1].replace(/[{}]/g,'')];
    else if(q=m[1].match(/^add \{([WUBRGC])\} or \{([WUBRGC])\}$/i))r=[`M,${q[1]}${q[2]},1`];
    else if(q=m[1].match(/^add that much (?:\{([WUBRGC])\}|mana in any combination of \{([WUBRGC])\} and\/or \{([WUBRGC])\})$/i))r=[`M,${q[1]||q[2]+q[3]},@`];
    else r=/^add [^.]+$/i.test(m[1])?lcl(m[1],X):null;
    if(!r||!r.some(x=>/^(?:amn|M),/.test(x)))return null;
    return r.map(x=>/^(?:amn,[^,]+|M,[^,]+,[^,]+)$/.test(x)?x+',k':x);
  }
  {const h=lnbk(s,false)||lpst(s)||ldies(s)||lbcp(s,X)||lcpT(s,X)||lgcm(s)||lswc(s)||leqa(s,X)||lckw(s,X)||lxfc(s,X);if(h)return[].concat(h)}
  if(m=s.match(/^((?:creatures|lands|artifacts|permanents)(?: and (?:creatures|lands|artifacts))?) (you control|target player controls|target opponent controls) don't untap during (?:your|their|that player's) next untap step$/i)){
    const F=m[1].toLowerCase().split(' and ').map(w=>w==='permanents'?'':w[0].toUpperCase()+w.slice(1,-1)).join('/');
    return[`frp,${F},${/^you/i.test(m[2])?'Y':/player/i.test(m[2])?'T':'To'}`]}
  if(/^each attacking creature doesn't untap during its controller's next untap step$/i.test(s))return['frp,atkr.Creature,A'];
  if(/^target creature an opponent controls doesn't untap during its controller's next untap step$/i.test(s))return['fz,n'];
  if(/^(?:~|it) doesn't untap during (?:your|its controller's) next untap step$/i.test(s)&&!X?.part)return['fz,m'];
  if(m=s.match(/^tap target ([^.]+? an opponent controls)(?:\. (?:it|that (?:creature|land|permanent|artifact)) doesn't| and it doesn't) untap during its controller's next untap step$/i)){
    q=lnp(m[1]);if(!q||q.other||q.who!=='O'||/[!:;,?@~#]/.test(q.flt)||!q.ts)return null;
    const f=/^(?:Creature|caepl|Land|Artifact|Permanent)?$/.test(q.flt)?'opp':q.flt.split('/').map(x=>x+'.opp').join('/');
    return[`t,${q.ts},${f},1,freeze`]}
  if(m=s.match(/^return (an?|two|three|x) (.*?)cards? at random from your graveyard to (your hand|the battlefield)( tapped)?$/i)){
    q=m[2]?lnp(m[2].trim()+' card'):{flt:''};if(!q||q.other||/[!:;,?@~#]/.test(q.flt))return null;
    const F=q.flt.replace(/\.?Card$/,'').replace(/^Card\.?/,'');
    return[`rgy,${ln(m[1])||'x'},${F},${/hand/i.test(m[3])?'h':m[4]?'t':'b'}`]}
  if(m=s.match(/^cast (?:(.+?) )?spells this turn as though they had flash$/i)){if(!m[1])return['flg'];q=lnp(m[1]+' spell');return ok(q)&&!q.other&&q.who==='A'?['flg,'+q.flt]:null}
  if(m=s.match(/^the next (?:(.+?) )?spell (of the chosen type )?you cast this turn can be cast as though it had flash$/i)){if(m[2])return m[1]?null:['flg,@,1'];if(!m[1])return['flg,,1'];q=lnp(m[1]+' spell');return ok(q)&&!q.other&&q.who==='A'?[`flg,${q.flt},1`]:null}
  // "…. Search its controller's graveyard, hand, and library for all cards with the same name as that card and exile them. Then that player shuffles"
  if(m=s.match(/^((?:exile|counter|destroy) target [^.]+|choose target card in a graveyard other than a basic land card)\. search its (controller|owner)'s graveyard, hand, and library for (?:all|any number of) cards with the same name as that \w+ and exile them\. (?:then that player shuffles|that player shuffles(, then draws a card for each card exiled from their hand this way))$/i)){
    const r=/^choose/i.test(m[1])?['G,1,nonBasic/nonLand']:one(m[1],/^(?:K,[^,]*,[xd],1|C,)/);
    return r&&[...r,/owner/i.test(m[2])?'xnm,O':m[3]?'xnm,,d':'xnm'].map((x,k)=>k&&m[3]&&x==='xnm,O'?'xnm,O,d':x)}
  // the target and everything else with its name
  if(/ with the same name as that \w+/i.test(s)){
    const u=s.match(/^(.+?)( target .+?) and (?:all|each) (?:(other) )?([a-z ]+?)( (?:that player|its controller) controls)? with the same name as that \w+( until ~ leaves the battlefield| to their owners' hands)?$/i)
      ||s.match(/^()(target creature) and all (other) (creatures)() with the same name as that creature get ([+-]\d+\/[+-]\d+) until end of turn$/i);
    if(!u)return null;
    const tok=/^tokens$/i.test(u[4]);if(!tok&&!u[3])return null;
    q=tok?{ts:'',flt:''}:lnp(u[4]);if(!q||q.who&&q.who!=='A'||!tok&&!/^(?:nonLand\.?|Creature|Artifact|Enchantment|Land|)$/.test(q.flt))return null;
    let r,flag='N'+(tok?'t':u[5]?'c':''),t=lnp(u[2]);if(!t||!ok(t)||t.other||t.who==='Y')return null;
    if(!u[1])r=[`K,c,~${u[6].replace(/\+/g,'').replace('/','/')},1,,`];
    else{
      const v=u[1].trim(),dm=v.match(/^~ deals (\d+) damage to$/i),mode=/^destroy$/i.test(v)?'d':/^exile$/i.test(v)?'x':/^return$/i.test(v)?'h':dm?'#'+dm[1]:null;
      if(!mode||(mode==='h')!==/hands$/.test(u[6]||''))return null;
      if(/until/.test(u[6]||'')){if(mode!=='x')return null;flag+='U'}
      // the others may only be of the types that the target can have
      if(!tok&&[...q.ts].sort().join('')!==[...t.ts].sort().join('')&&!/permanents$/i.test(u[4]))return null;
      r=[`K,${t.ts},${mode},1,,${flat(t)}`];
    }
    return[`${r[0]},${t.who==='O'?'O':''},${flag}`];
  }
  // phasing out
  if(/ phases? out$/i.test(s)){
    if(/^~ phases out$/i.test(s))return['pho,S'];
    if(/^(?:enchanted|equipped) (?:creature|permanent) phases out$/i.test(s))return['pho,E'];
    if(m=s.match(/^([^.]*\btarget (?:creature|permanent|artifact)[^.]*)\. (?:it|that (?:creature|permanent|artifact)) phases out$/i)){const r=one(m[1],/^(?:K|ct|p|P|t|ut),/);return r&&!/^K,[^,]*,[dxhst]/.test(r[0])?[...r,'pho,Z']:null}
    if(m=s.match(/^(up to (?:one|two|three|x) |any number of )?(other |another )?target (.+?) phases? out$/i)){
      if(/\bwith\b|that |attack|block/i.test(m[3])&&!/with (?:out )?flying$/.test(m[3]))return null;
      q=lnp('target '+m[3].replace(/\b(creatures|permanents|artifacts|lands|planeswalkers)\b/gi,x=>x.slice(0,-1)));if(!ok(q)||q.other)return null;
      const f=flat(q),n=!m[1]?'1':/any/i.test(m[1])?'20':/\bx /i.test(m[1])?'x':ln(m[1].match(/to (\w+)/)[1]),o=m[2]?f?f.split('/').map(x=>x+'.oth').join('/'):'oth':f;
      return[`K,${q.ts},o,${n},,${o}${q.who==='A'?'':','+q.who}`]}
    if(m=s.match(/^(?:all|each) (.+?) phases? out$/i)){q=lnp(m[1]);return ok(q)&&!q.other&&!/with|that|target/i.test(m[1])?[`W,${q.ts},o,${q.who==='A'?'A':q.who},${flat(q)}`.replace(/,$/,'')]:null}
    return null;
  }
  // "becomes blue", "becomes the basic land type of your choice"
  /* request 267: "loses all abilities and becomes a green Elk creature with base power and toughness 3/3" */
  if(m=s.match(/^(until end of turn, )?target ([^.]+?) loses all abilities and becomes an? (white|blue|black|red|green) ([A-Z]\w+)(?: creature)? with base power and toughness (\d+)\/(\d+)( until end of turn)?$/i)){
    q=lnp('target '+m[2]);if(!ok(q)||q.other||/[!:;,@#]/.test(q.flt))return null;
    return[`tgp,${q.flt||(q.ts==='c'?'Creature':'')},${q.who},shape,${m[4]}/${m[5]}/${m[6]}/${{white:'W',blue:'U',black:'B',red:'R',green:'G'}[m[3].toLowerCase()]}${m[1]||m[7]?'':',p'}`]}
  const look=w=>{const L=w.toLowerCase(),c={white:'W',blue:'U',black:'B',red:'R',green:'G'};let y;
    if(L==='colorless')return'cC';if(L==='all colors')return'cWUBRG';if(L==='the color of your choice')return'c*';if(L==='the color or colors of your choice')return'c**';if(c[L])return'c'+c[L];
    if(y=L.match(/^(white|blue|black|red|green) in addition to its other colors$/))return'c+'+c[y[1]];
    if(L==='the basic land type of your choice')return'l*';if(y=w.match(/^an? (Plains|Island|Swamp|Mountain|Forest)$/))return'l'+y[1];return null};
  if(m=s.match(/^(~|target [^.]+?) (gets [^. ]+|gains \w+)(?:,? and|,) becomes ([^.,]+?)(?:, and (gains \w+))? until end of turn$/i)){
    const S=look(m[3]),r=S&&one(`${m[1]} ${m[2]}${m[4]?' and '+m[4]:''} until end of turn`,/^(?:p|b),/);return r&&[...r,`lok,${m[1]==='~'?'S':'Z'},${S}`]}
  if(m=s.match(/^(~|enchanted (?:creature|permanent)|target [^.]+?) becomes? ([^.]+?)( until end of turn)?$/i)){
    const S=look(m[2]),d=m[3]?'':',p';
    if(S){
      if(m[1]==='~')return[`lok,S,${S}${d}`];
      if(/^enchanted/i.test(m[1]))return[`lok,E,${S}${d}`];
      q=lnp(m[1]);if(!ok(q)||q.other||/\bspell|\bwith\b|\band\b/i.test(m[1]))return null;
      if((S[0]==='l')!==(q.ts==='l'))return null;
      return[`tgp,${q.flt||(q.ts==='l'?'Land':'')},${q.who},look,${S}${d}`]}
    // "becomes black and gains fear until end of turn", "gets +1/+1 and becomes the color of your choice until end of turn"
    if(!m[3])return null;
    if(q=m[2].match(/^(.+?) and ((?:gains|gets) .+)$/i)){const S2=look(q[1]),r=S2&&one(m[1]+' '+q[2]+' until end of turn',/^(?:p|b),/);return r&&[...r,`lok,${/^target/i.test(m[1])?'Z':m[1]==='~'?'S':'E'},${S2}`]}
    return null}
  if(m=s.match(/^(target creature) becomes (\w+) until end of turn\. (untap|tap) that creature$/i)){const S=look(m[2]),r=S&&lcl0(`${m[3]} target creature`,X);return r&&[...r,`lok,Z,${S}`]}
  if(m=s.match(/^(~ deals \d+ damage to target creature)\. that creature becomes (\w+) until end of turn$/i)){const S=look(m[2]),r=S&&one(m[1],/^K,/);return r&&[...r,`lok,Z,${S}`]}
  return null;
}
/* request 224: the instruction of another player ("each player who controls a Forest creates …", "each opponent may … For each
   opponent who does, …") is read in the second person and becomes epl. Only operations that epl can carry out for a person. */
const EPLV=/^(?:creates?|draws?|puts?|returns?|searche?s?|gains?|loses?|mills?|sacrifices?|investigates?|discards?|untaps?)$/i;
function leplYou(t){
  let x=t.trim().replace(/\.$/,'').replace(/ of their choice\b/gi,'');
  const w=x.split(' ')[0];if(!EPLV.test(w)||/\byour?\b/i.test(x))return null; // "your graveyard" is the caster's, not that player's
  x=x.replace(/(^|, then | and |, )(creates|draws|puts|returns|searches|gains|loses|mills|sacrifices|investigates|discards|untaps|shuffles|reveals)\b/g,(_,a,v)=>a+(v==='searches'?'search':v.replace(/s$/,'')));
  return x.replace(/\btheir\b/g,'your').replace(/\bthey(?= (?:control|own))/g,'you').replace(/\bthat player controls\b/g,'you control');
}
function leplFx(t,X,own){ // own: the controller of the ability follows it, so ~ may be named
  let x=t.trim().replace(/\.$/,'').replace(/^(search your library for [^.,]+?) and put it onto the battlefield$/i,'$1, put it onto the battlefield, then shuffle');if(/["•]|\btarget\b|\bthis way\b|\bthat\b|\bthose\b|\binstead\b|\bwould\b|\bunless\b/i.test(x))return null;
  if(/^untap a land you control$/i.test(x))return'nto@Land';
  {const m=x.match(/^put an? ([a-z, ]+?) card from your hand onto the battlefield$/i); // "an artifact, creature, enchantment, or land card" (Show and Tell)
    if(m&&!/^land$/i.test(m[1])){const T=m[1].toLowerCase().split(/,? or |, /);if(T.every(y=>/^(?:artifact|creature|enchantment|land|planeswalker)$/.test(y)))return'pa@1@'+T.map(cap1).join('/')}}
  if(/^return a card from your graveyard to your hand$/i.test(x))return'h@1@@h';if(/^put (a|two) \+1\/\+1 counters? on a creature you control$/i.test(x))return'pch@'+(/two/i.test(x)?2:1);
  if(/^return (?:a|one) (.+) you control to (?:its|their) owner's hand$/i.test(x)){const q=lnp(x.match(/^return (?:a|one) (.+? you control) to/i)[1]);return q&&!q.other&&!/[,@&]/.test(q.flt)?'k@1@'+(q.flt||'perm'):null}
  let r=lcl(x,X);if(!r){const e=leff(x+'.');r=e.ok&&!e.pay&&!e.cnd?e.fx:null}if(!r||!r.length)return null;
  const ok=r.every((f,i)=>/^(?:D|I),[^,]+,Y$/.test(f)||/^H,[^,]+(?:,Y)?$/.test(f)||/^L,[^,]+,Y$/.test(f)||/^O,[^,]+,\{?[^,]*,Y(?:,t)?$/.test(f)||/^Q,[^,]+,Y(?:,r)?$/.test(f)&&(i===r.length-1||/^Q,9,/.test(f))||/^E,[a-z]+,[^,]+,Y(?:,[^,]*)?$/.test(f)&&i===r.length-1||
    /^J,[^,]+,Y,[^,]*(?:,t)?$/.test(f)||/^h,[^,]+,[^,]*(?:,h)?$/.test(f)||/^R,[^,]+,[bh](?:,[^,]*){0,2}$/.test(f)||/^pl,/.test(f)||own&&/^P,[^,-]+,S$/.test(f)||/^P,[^,-]+,A(?:,[^,]*)?$/.test(f)||/^n,[^,]+$/.test(f)&&/^untap (?:all|each) /i.test(x));
  return ok&&!r.some(f=>/[@&|;]/.test(f))?r.map(f=>/^R,[^,]+,b/.test(f)&&!/battlefield tapped/i.test(x)?f.replace(/^(R,[^,]+,b)(?:,([^,]*))?.*$/,'$1,$2,u'):f).map(f=>f.replace(/,/g,'@')).join('&&'):null;
}
function leplCond(w,X){ // "who controls a Forest": the condition in the second person
  let c=w.trim().replace(/^controls\b/,'you control').replace(/^doesn't control\b/,"you don't control").replace(/^has\b/,'you have').replace(/^(lost|gained|attacked|cast|didn't)\b/,'you $1').replace(/\btheir\b/g,'your').replace(/\bthey control\b/g,'you control');
  let m=c.match(/^you (don't )?control (?:a|another) (?:permanent|creature|artifact) named ~$/);if(m)return(m[1]?'^':'')+'ctl!namedSelf!1';
  if(!/^you\b/.test(c)||/\bthis way\b|\bthan\b/.test(c))return null;
  const k=lasl(c);return k&&!/[,@&>]/.test(k)?k:null;
}
/* request 228: "INSTRUCTION unless that player A or B": epl with a choice of costs (alternatives joined by ||) and the instruction
   as what happens to everyone who pays none of them. lp@N pays life, pm@N pays generic mana. */
function lunless(s,X){
  const m=s.match(/^(.+?) unless (?:that player|they|he or she) (.+)$/i);if(!m)return null;
  const alt=m[2].split(/,? or (?=(?:sacrifice|discard|pay|return)s?\b)/).map(t=>{let k;
    if(k=t.match(/^pays? (\d+) life$/))return'lp@'+k[1];if(k=t.match(/^pays? \{(\d+)\}$/))return'pm@'+k[1];
    if(!/^(?:sacrifice|discard|return)s? /.test(t)||/\banother\b|\bthat\b/.test(t))return null;
    const f=leplFx(leplYou(t.replace(/^(\w+?)s? /,'$1s '))||'',X);return f&&/^(?:E|Q|k)@/.test(f)&&!/&&/.test(f)&&!/^Q@9/.test(f)?f:null});
  if(!alt.every(Boolean))return null;
  let k=m[1].match(/^~ deals (\d+) damage to (that player|target player|target opponent|each opponent|each player)$/i),who,no;
  if(k){who=k[2];no=`^L@${k[1]}@X@d`}
  else if(k=m[1].match(/^(that player|target player|target opponent|each opponent|each player) ((?:loses|sacrifices|discards|returns) .+)$/i)){who=k[1];no=/another/.test(k[2])?null:leplFx(leplYou(k[2])||'',X)}
  if(!no)return null;
  who=/^that player$/i.test(who)?(EPC==='Z'?null:EPC||'X'):EPLW[who.toLowerCase()];
  return who?[`epl,${who},,u,${alt.join('||')},,${no}`]:null;
}
var EPX=0,EPC='';const EPLW={'each player':'A','each other player':'O','each opponent':'O','target player':'T','target opponent':'To','a chosen opponent':'c'};
// who "that player" and "its controller" are, from what stands before the sentence
function eplBefore(b){
  if(/\btarget (?:player|opponent)\b/i.test(b))return'U';
  return /\btarget (?:[a-z/-]+(?:,? (?:and |or )?))*(?:creature|permanent|artifact|enchantment|land|planeswalker|spell)\b/i.test(b)&&!/\btargets\b|\btarget [^.]*\btarget\b|\b(?:two|three|x|any number of|other) target\b/i.test(b)?'Z':'';
}
const eplWho=w=>{w=w.toLowerCase();return w==='that player'?EPX?'X':EPC:w==='its controller'?EPC==='Z'?'Z':null:EPLW[w]};
function lepl(s0,X){
  let s=s0.trim().replace(/^Tempting offer — /,'').replace(/\.$/,''),m,pre=[];
  // Tempt with Discovery: the searches all end with a shuffle
  s=s.replace(/\. Then each player who searched a library this way shuffles$/i,'').replace(/For each opponent who searches a library this way, /i,'For each opponent who does, ');
  if(/^(.+?)\. (?=Each (?:player|opponent) may [^.]+\. (?:For each|Each))/i.test(s)){const k=s.search(/\. Each (?:player|opponent) may /i),p=s.slice(0,k);if(/\btarget\b/i.test(p)||!(pre=lcl(p.replace(/^(search your library for [^.,]+?) and put it onto the battlefield$/i,'$1, put it onto the battlefield, then shuffle'),X)))return null;s=s.slice(k+2);if(!/battlefield tapped/i.test(p))pre=pre.map(f=>f.replace(/^(R,[^,]+,b)(?:,([^,]*))?$/,(_,a,b)=>a+','+(b||'')+',u'))}
  // "each opponent may A. For each opponent who does, B" / "Each opponent who doesn't loses 1 life" / "… who can't …"
  const V='each player|each other player|each opponent';
  if(m=s.match(/^(each player|each opponent|you and a chosen opponent each) (sacrifices?|discards?) (.+?)\. Each (?:player|opponent) who (?:sacrificed|discarded) [^.]*? this way ([^.]+)$/i)){
    const A=leplFx(leplYou(m[2].replace(/s?$/,'s')+' '+m[3])||'',X),b=leplFx(leplYou(m[4])||'',X);
    return A&&b&&!/&&/.test(A)?[`epl,${/^you/i.test(m[1])?'c':EPLW[m[1].toLowerCase()]},,${/^you/i.test(m[1])?'b':''},${A},${b}`]:null;
  }
  if(m=s.match(new RegExp('^('+V+") (may )?([^.]+)\\. (for )?each (player|opponent) who (does|does so|do|doesn't|didn't|can't)(,)? ([^.]+)$",'i'))){
    const who=EPLW[m[1].toLowerCase()],A=leplYou(m[3]);if(!A||!m[4]!==!m[7]||/opponent/.test(m[1])&&/player/.test(m[5]))return null;
    const no=/n't$/.test(m[6]);if(!m[2]!==/^can't$/i.test(m[6]))return null;
    if(!/n't$/.test(m[6])&&/player/.test(m[1])&&/opponent/.test(m[5]))return null;
    const f=leplFx(A,X);if(!f||!m[2]&&!/^(?:Q@[1-9x]|E@)/.test(f))return null;
    const cre=m[8].replace(/^you /i,'');
    const b=m[4]?leplFx(cre,X,1):leplFx(leplYou(m[8])||'',X);if(!b)return null;
    return[...pre,`epl,${who},,${m[2]?'m':''},${f},${no?'':(m[4]?'^':'')+b}${no?','+(/player/.test(m[1])&&/opponent/.test(m[5])?'~':'')+(m[4]?'^':'')+b:''}`];
  }
  if(pre.length||/\. /.test(s))return null;
  {const u=lunless(s,X);if(u)return u}
  if(m=s.match(/^you and (target opponent|target player|a chosen opponent) each (?!who\b)(.+)$/i)){
    const A=leplYou(m[2].replace(/^\w+/,v=>v+(/(?:s|sh|ch)$/.test(v)?'es':'s')).replace(/^searches/,'searches'),X),f=A&&leplFx(A,X);if(!f)return null;
    const w=EPLW[m[1].toLowerCase()];return /^D@\d+@Y$/.test(f)&&w!=='c'?[`D,${f.split('@')[1]},${w},both`]:[`epl,${w},,b,${f}`];
  }
  if(m=s.match(/^each player other than (target player|its controller) (creates .+)$/i)){
    const w=eplWho(m[1]);if(!w)return null;const f=/^creates a token that's a copy of it$/i.test(m[2])&&w==='Z'?'cp@Z':/\bit\b/.test(m[2])?null:leplFx(leplYou(m[2])||'',X);
    return f?[`epl,${w},,n,${f}`]:null;
  }
  if(m=s.match(/^for each (?:creature|permanent|land|artifact|enchantment|planeswalker) (?:destroyed|exiled|put into a graveyard) this way, its controller( may)? (.+)$/i)){
    if(EPC!=='G')return null;const A=leplYou(m[2]),f=A&&leplFx(A,X);return f?[`epl,G,,${m[1]?'m':''},${f}`]:null;
  }
  if(m=s.match(new RegExp('^('+V+'|that player|its controller|target player|target opponent|a chosen opponent)(?: who ((?:controls|doesn\'t control|has|lost|gained|attacked|cast|didn\'t) .+?))?( may)? ((?:creates?|draws?|puts?|returns?|search(?:es)?|gains?|loses?|mills?|sacrifices?|investigates?|discards?|untaps?) .+|investigates?)$','i'))){
    const who=eplWho(m[1]);if(!who)return null;if(/^T|^c$/.test(who)&&(m[2]||!m[3]&&who!=='c'&&!/^creates /i.test(m[4])))return null; // the plain sentence with a target is the reader's own
    let c='';if(m[2]&&!(c=leplCond(m[2],X)))return null;
    const A=leplYou(m[4]),f=A&&leplFx(A,X);if(!f)return null;
    if(/^T/.test(who)&&/^creates /i.test(m[4])&&!m[2]&&!m[3]&&/^O@\d+@(?:\d+|\{[^@&]*)@Y(?:@t)?$/.test(f)&&/^target/i.test(m[1]))return[f.replace(/@/g,',').replace(/,Y(?=$|,t$)/,','+(/opponent/i.test(m[1])?'To':'T'))]; // the target player gets the token
    // no condition, no choice, the same amount for everyone: the plain operations with that player as their recipient
    if(!c&&!m[3]&&f.split('&&').every(g=>/^(?:O@\d+@\{[^@]*|[DLHQ]@\d+)@Y$/.test(g)||/^H@\d+$/.test(g)))return who==='c'||who[0]==='T'?[`epl,${who},,,${f}`]:f.split('&&').map(g=>(/^H@\d+$/.test(g)?g+'@Y':g).replace(/@/g,',').replace(/Y$/,who));
    return[`epl,${who},${c},${m[3]?'m':''},${f}`];
  }
  return null;
}
// "Spend this mana only to cast Vampire, Cleric, and/or Demon spells", "… to cast an Elemental spell or a Chandra planeswalker spell",
// "… to activate abilities of artifacts": {add, F (filter for spells, - for none), AB (filter for the source of an ability, * for any)}
function lonly(t,loose){
  const m=t.match(/^(Add [^.]+?)\. Spend this mana only to (?:cast (.+?) spells?)?(?:,? (?:or|and) (?:to )?)?(?:activate (?:an ability|abilities)(?: (?:of|from) (?:an? )?(.+?)(?: sources?)?)?)?\.?$/i);
  if(!m||!m[2]&&!/activate/.test(t)||!loose&&/for each|equal|where|\bX\b/i.test(m[1]))return null;
  const kinds=w=>{
    const L=w.split(/,? (?:and\/or|and|or) |, /).map(x=>x.replace(/^(?:an? )/,'').replace(/ spells?$/,'').trim()),R=[];
    for(const x of L){
      if(!/^(?:[A-Z][a-z]+(?: planeswalker)?|(?:legendary )?(?:artifact|creature|enchantment|planeswalker|instant|sorcery)s?|noncreature|legendary|colorless|multicolored)$/.test(x))return null;
      const q=lnp(x.replace(/s$/,'')+' card');if(!q||!q.flt||q.flt==='caepl'||/[!:;,/]/.test(q.flt))return null;R.push(q.flt)}
    return R.join('/')};
  const F=m[2]?kinds(m[2]):'-',AB=/activate/.test(t)?m[3]?kinds(m[3]):'*':'';
  return F==null||AB==null?null:{add:m[1],F,AB};
}
var LCL_CNT=0,LEPL=0;function lcl(s,X){const r=lclA(s,X);if(r||LEPL||!/\b(?:each (?:other )?(?:player|opponent)|that player|its controller|target (?:player|opponent) (?:may|creates)|unless (?:that player|they)|(?:target|chosen) (?:player|opponent) each|a chosen opponent)\b/i.test(s))return r;LEPL=1;try{return lepl(s,X)}finally{LEPL=0}}
function lclA(s,X){if(/^return any number of target .* from your graveyard /i.test(s))return null;if(/^~ assigns no combat damage this turn\.?$/i.test(s.trim()))return['nac'];/* request 219 */{const m=s.match(/^(each player|each opponent) sacrifices (a|an) (.+?)(?: of their choice)?\. Each (?:player|opponent) who can't discards a card\.?$/i);if(m){const q=lcl0(m[1]+' sacrifices '+m[2]+' '+m[3],{});return q&&q.length===1&&/^E,[a-z]+,1,[AO],[^,]*$/.test(q[0])?[q[0]+',d']:null}}/* request 218: "target player …, equal to the number of cards in that player's hand" */if(/\btarget (?:player|opponent)\b/i.test(s)&&!/\btarget [^.]*\btarget /i.test(s))s=s.replace(/((?:number of|for each) (?:nonbasic |basic )?(?:lands?|creatures?|artifacts?|cards?)) (?:that player controls|they control|(in) (?:that player's|their) (hand))\b/i,(w,c,i)=>c.replace(/card$/,'cards')+(i?" in target player's hand":' target player controls'));/* "that player mills X cards, where X is the number of cards in their hand": the player of the trigger */if(/\b(?:that player|defending player)\b/i.test(s)&&!/\btarget|\beach (?:player|opponent)/i.test(s)&&/\b(?:number of|for each) /i.test(s)){const DP=!/\bthat player\b/i.test(s);s=s.replace(/((?:number of|for each) (?:[a-z-]+ )*?cards?) in (?:their|that player's) hand\b/i,(_,c)=>/(?:number of|for each) cards?$/i.test(c)?c.replace(/card$/,'cards')+(DP?" in defending player's hand":" in event player's hand"):_).replace(/((?:number of|for each) [^.,]+?) (?:that player controls|they control)\b/i,DP?'$1 defending player controls':'$1 event player controls')}const sv=LCL_CNT;LCL_CNT=0;const r=lphE(s,X)||lcl0(s,X)||lpvE(s)||lrvE(s,X);const bad=LCL_CNT;LCL_CNT=sv;if(bad&&r)return null;
  /* an amount of the target player needs an effect that targets that player */if(r&&r.some(x=>/[,#](?:targetHand|tn\.)/.test(x))){for(let k=0;k<r.length;k++)if(/[,#](?:targetHand|tn\.)/.test(r[k])){if(/[+*]/.test(r[k]))return null;r[k]=r[k].replace(/^((?:L|D|H|Q|I),[^,]+),X(?=,|$)/,'$1,T');if(!/^(?:L|D|H|Q|I),[^,]+,T(?=,|$)/.test(r[k]))return null}}return r}
// the target of the one targeting effect in r may not be ~ itself: oth in its filter; null when no filter slot is known
function othT(r){
  if(!r)return null;const SL={p:[4,'Creature'],P:[2,'Creature'],K:[4,''],t:[1,''],ut:[0,''],S:[2,''],h:[1,''],J:[2,''],ct:[3,'Creature']};let n=0;
  const o=r.map(x=>{const a=x.split(','),k=a[0];if(k==='F'){n++;return x}/* leaves ~ out by itself */if(k==='k'&&a.length<4){n++;return x+',,o'}
    if(!SL[k]||k==='P'&&a[2]!=='T'||k==='ct'&&a[3]!=='T'||k==='p'&&/^[SZXJ]$/.test(a[4]||''))return x;
    n++;const i=SL[k][0]+1;while(a.length<=i)a.push('');a[i]=(a[i]||SL[k][1]||(a[1]==='c'?'Creature':'')).split('/').map(f=>f?f+'.oth':'oth').join('/');return a.join(',')});
  return n===1?o:null}
// sentences of often played cards, each with commands the engine already has
function lplay(s,X){
  let m,q,n;/* X: the count after "where X is", else the X that was paid */const wh=s.match(/^(.+?),? where X is (.+)$/i),W0=wh?wh[1]:s,cx=wh?lcount(wh[2]):'x';const F=q=>q.flt==='caepl'||/^(Creature|Artifact|Enchantment|Planeswalker|Land|\/)*$/.test(q.flt)?'':q.flt;
  if(m=s.match(/^exile (?:up to one )?(another |other )?target ([^.]+?) blinkedtonextend$/i)){
    if(/ and |target|attacked|blocked|other than|graveyard|\bwith\b/i.test(m[2]))return null;
    q=lnp('target '+m[2]);if(!q||q.other||/[!:;,?~]/.test(q.flt))return null;
    const f=F(q),o=m[1]?'oth':'';return[`K,${q.ts},x,1,,${f&&o?f.split('/').map(x=>x+'.oth').join('/'):f+o},${q.who==='Y'?'Y':q.who==='O'?'O':''},E`]}
  /* request 110: "up to two target creatures each get +2/+2 and gain trample until end of turn": p with a filter and a count */
  if(m=s.match(/^up to (two|three|four) target creatures( you control)?( each)? ((?:get|gain) .+ until end of turn)$/i)){
    const r=lcl('target creature'+(m[2]||'')+' '+m[4].replace(/^(get|gain)\b/i,'$1s').replace(/ and gain /i,' and gains '),X);if(!r||r.length!==1||!/^p,/.test(r[0]))return null;
    const z=r[0].split(',');if(z.length>6)return null;while(z.length<6)z.push('');if(z[4]&&z[4]!=='*')return null;z[4]='';z[5]=z[5]||(m[2]?'mine':'Creature');return[z.join(',')+','+ln(m[1])]}
  /* requests 510 and 511: a target with a filter, all opposing creatures, all unblocked ones, and until your next turn */
  if(m=s.match(/^(another target creature(?: you control| an opponent controls)?|target creature other than ~|target creature you control|creatures your opponents control|each unblocked creature) (?:has|have) base power and toughness (\d+)\/(\d+) until end of turn$/i)){
    const w=m[1].toLowerCase();return[`bpt,${m[2]},${m[3]},`+(w==='each unblocked creature'?'AA,ubk':/^creatures/.test(w)?'AO':'T,'+[/^another|other than/.test(w)&&'oth',/you control$/.test(w)&&'mine',/opponent controls$/.test(w)&&'opp'].filter(Boolean).join('.'))]}
  if(m=s.match(/^(up to one )?target ((?:artifact|creature|planeswalker)(?:(?:,? or |, )(?:artifact|creature|planeswalker))*)( an opponent controls)? loses all abilities until your next turn(\. if it's a creature, it also has base power and toughness (\d+)\/(\d+) until your next turn)?$/i)){
    const T=m[2].split(/,? or |, /).map(x=>x[0].toUpperCase()+x.slice(1)).join('/');return[`tgp,${T},${m[3]?'O':'A'},shape,${m[4]?`/${m[5]}/${m[6]}/`:'///'},,${m[1]?'1':''},yn`]}
  /* request 99 and bpt: base power and toughness until end of turn, with an ability gained at the same time */
  if(m=s.match(/^(?:until end of turn, )?(~|it|target creature|creatures you control) (?:has|have) base power and toughness (\d+|x)\/(\d+|x)(?: until end of turn)?(?:,? and (?:gains?|has|have) (.+?))?(?: until end of turn)?(?:, where x is (.+))?$/i)){
    if(!/until end of turn/i.test(s)||m[1]==='it')return null;const x=m[5]?lcount(m[5]):null;if(/x/i.test(m[2]+m[3])&&m[5]&&!x)return null;
    const v=y=>/x/i.test(y)?(x||'x'):y,w=/^c/i.test(m[1])?'A':m[1]==='~'?'S':'T',k=m[4]?lkw(m[4]):'';if(k==null||w!=='A'&&/x/i.test(m[2]+m[3]))return null;
    return[`bpt,${v(m[2])},${v(m[3])},${w}`,...(k?[w==='A'?'B,0,0,'+k:w==='S'?'b,0,0,'+k:'p,0,0,'+k+',Z']:[])]}
  // several at once: "exile up to two target creatures you control, then return those cards to the battlefield [tapped] under …"
  if(m=s.match(/^exile (up to )?(two|three|x|any number of) (other )?(target .+? you control)(?:,? then return|\. return) (?:those cards|them|those permanents) to the battlefield( tapped)? under (their owner's|their owners'|your) control( at the beginning of the next end step)?$/i)){
    q=lnp(m[4].replace(/^target /i,'').replace(/^(.+?), (.+?),? and\/or /i,'$1, $2, or '));
    if(!q||/[!:;,@#]/.test(q.flt))return null;
    const F=[q.flt==='Permanent'?'':q.flt,m[3]?'oth':''].filter(Boolean);
    if(F.length>1&&/\//.test(F[0]))return null;
    return[`e,1,,${F.join('.')||'Permanent'},${({two:2,three:3,x:'x'})[m[2].toLowerCase()]||'*'},${m[5]?'t':''}${/^your/i.test(m[6])?'y':''}${m[7]?'z':''}`.replace(/,+$/,'')];
  }
  if(m=s.match(/^destroy target artifact or enchantment and up to one other target artifact or enchantment$/i))return['K,ae,d,2,,Artifact/Enchantment'];
  /* "another target X", "target X other than ~", "up to one other target X": read it as "target X", then keep ~ out of the choice with oth (request 40) */
  if(/\banother target\b|\bother target\b|\btarget [^.,]+? other than ~/i.test(s)){
    if((s.match(/\btarget\b/gi)||[]).length>1&&!/^target creature you control fights another target creature/i.test(s)||/\btarget (?:player|opponent)\b|\bany other target\b/i.test(s))return undefined;
    const t=s.replace(/\banother target\b/gi,x=>x[0]==='A'?'Target':'target').replace(/\b(up to (?:one|two|three)) other target\b/gi,'$1 target').replace(/(\btarget [^.,]+?) other than ~/i,'$1');
    if(/\bother target\b/i.test(t))return undefined;
    /* blink: e,1 with a filter; the exile and return pair (rbi) would return the trigger's subject instead of the target */if(m=t.match(/^exile (?:up to one )?target (creature|permanent|nonland permanent) you (?:control|own),? (?:then|and) return (?:it|that card) to the battlefield under (?:its owner's|your) control$/i))return[flickOne(/creature/i.test(m[1])?'Creature.oth':'oth',t)];return othT(lcl(t,X))}
  /* damage divided at will, any targets (request 30) */
  if(m=W0.match(/^(?:~|it|he|she) deals (\w+) damage divided as you choose among (one or two|one, two, or three|any number of|up to (?:two|three|four)) target (.+)$/i)){n=ln(m[1]);const k=/any/i.test(m[2])?'':/^one or/i.test(m[2])?2:/^one,/i.test(m[2])?3:{two:2,three:3,four:4}[m[2].split(' ')[2].toLowerCase()];q=lnp(m[3]);if(!q||q.ts!=='c'||q.other||/[!:;#,]/.test(q.flt)||wh&&!/^x$/i.test(n))return null;n=/^x$/i.test(n)?cx:n;const w=q.flt.replace(/^Creature$/,''),o=q.who==='O'?'opp':q.who==='Y'?'mine':'',fl=o?(w||'Creature').split('/').map(x=>x+'.'+o).join('/'):w;return n&&/^(\d+|x|n?[A-Za-z][\w./]*)$/i.test(n)?['divide,'+n+','+k+',c'+(fl?','+fl:'')]:null}
  if(m=W0.match(/^(?:~|it|he|she) deals (\w+) damage divided as you choose among (one or two|one, two, or three|any number of|up to (?:two|three|four)) targets$/i)){n=ln(m[1]);const k=/any/i.test(m[2])?'':{one:m[2].length>10?3:2,two:2,three:3,four:4}[m[2].split(' ')[/^up/i.test(m[2])?2:0].toLowerCase().replace(',','')];if(wh&&!/^x$/i.test(n))return null;n=/^x$/i.test(n)?cx:n;return n&&/^(\d+|x|n?[A-Za-z][\w./]*)$/i.test(n)?['divide,'+n+(k?','+k:'')]:null}
  /* requests 65, 76 and 89 */
  if(m=s.match(/^return all (.+? cards) from your graveyard to your hand$/i)){q=lnp(m[1]);return q&&q.flt&&!q.other&&!/[!:;#,]/.test(q.flt)?['h,all,'+q.flt.replace(/\.Card\b/g,'')]:null}
  if(m=s.match(/^(target player shuffles their|(?:you )?shuffle your) graveyard into (?:their|your) library$/i))return['shuffleGY,'+(/^target/i.test(m[1])?'T':'Y')];
  if(/^(?:if (?:~|it) isn't prepared, )?(?:~|it) becomes prepared$/i.test(s))return['prepare'];
  if(m=s.match(/^target (player|opponent) discards (a|two|three|four|X) cards? at random$/i))return(n=ln(m[2]))?[`Q,${String(n).toLowerCase()},T,r`]:null;
  if(m=s.match(/^(each opponent |each player )?discards? (a|two|three|four) cards? at random$/i))return[`Q,${ln(m[2])},${!m[1]?'Y':/opp/i.test(m[1])?'O':'A'},r`];
  if(m=s.match(/^you and target opponent each draw (a|two|three|four|five) cards?$/i))return[`D,${ln(m[1])},T,both`];
  if(/^put target card from a graveyard on top of its owner's library$/i.test(s))return['h,1,,ontop,A'];if(/^put target creature card from a graveyard onto the battlefield under its owner's control$/i.test(s))return['J,1,A,Creature,O'];
  if(m=s.match(/^put (?:up to one )?target (?:(.+?) )?card from (a|your) graveyard on the bottom of (?:its owner's|your) library$/i)){q=m[1]?lnp(m[1]+' card'):{flt:''};return!q||m[1]&&!q.flt||/[!:;,]/.test(q.flt)?null:[`h,1,${q.flt.replace(/\.Card\b|^Card$/g,'')},bottom,${m[2]==='a'?'A':'Y'}`]}
  /* tap up to N targets, also with "don't untap" (request 34) */
  if(m=s.match(/^tap (?:up to )?(two|three|four|five|six) target ([^.]+?)(\. (?:those|they|each of those) ?(?:creatures|permanents)? (?:don't|doesn't) untap during their controllers?(?:'s|') next untap steps?)?$/i)){q=lnp(m[2]);if(!q||q.other||/[!:;,]/.test(q.flt))return null;const sx=q.who==='O'?'.opp':q.who==='Y'?'.mine':'',f=q.flt==='Creature'?sx.slice(1):q.flt==='caepl'||!q.flt?sx.slice(1):q.flt.split('/').map(x=>x+sx).join('/');return[`t,${q.ts},${f},${ln(m[1])}${m[3]?',freeze':''}`]}
  if(m=W0.match(/^amass (zombies |orcs |goblins )?(\d+|X)$/i)){const g=/x/i.test(m[2])?cx:wh?null:m[2];return g&&/^(\d+|x|n?[A-Za-z][\w./]*)$/.test(g)?[`amass,${g},${/orcs/i.test(m[1]||'')?'Orc':/gob/i.test(m[1]||'')?'Goblin':'Zombie'}`]:null}
  /* counterspells for a card type, a color or several types (request 39) */
  /* counterspells for abilities and for what targets something (requests 504 and 505): C,KIND+LETTERS,UNLESS,FILTER,,,AIMS,SOURCE,WHO */
  if(/^counter target .*(?:\bability\b|that targets )/i.test(s)&&(m=s.match(/^counter target (.+?)(?: from an? (.+?)(?: source)?)?( an opponent controls| you don't control)?(?: that targets (.+?))?(?: unless (?:its|that ability's) controller pays \{(\d+|x)\})?$/i))){
    const KW={activated:'a',triggered:'t',loyalty:'l'},SP={instant:'Instant',sorcery:'Sorcery',aura:'Aura',artifact:'Artifact',enchantment:'Enchantment',legendary:'Legendary',colorless:'Colorless'};
    let ab='',kind='',F=[];
    for(let w of m[1].toLowerCase().replace(/^spell or ability$/,'spell, activated, triggered').split(/, or |, | or /)){
      w=w.replace(/ ability$/,'');
      if(KW[w]){ab+=KW[w];continue}
      w=w.replace(/ ?spell$/,'');
      if(w===''||w==='noncreature'||w==='creature'){if(kind||F.length)return null;kind=w===''?'A':w[0]}
      else if(SP[w]&&!kind)F.push(SP[w]);else return null}
    if(F.length){kind='A';if(F.join()==='Instant,Sorcery'){kind='i';F=[]}}
    const SRC={artifact:'Artifact',creature:'Creature',enchantment:'Enchantment',land:'Land',noncreature:'nonCreature',planeswalker:'Planeswalker'},from=m[2]?m[2].toLowerCase().split(/, or |, | or /).map(x=>SRC[x]):[];
    if(from.some(x=>!x)||from.length&&(kind||!ab))return null;
    const aims=(m[4]||'').split(/ or (?=an? )/).filter(Boolean).map(w=>{if(w==='you')return'Y';if(w==='a player')return'P';if(w==='~')return'S';const t=w.match(/^an? (.+?)( you control)?$/i);if(!t)return null;const T=t[1].split(' or ').map(x=>({permanent:'Permanent',creature:'Creature',artifact:'Artifact',enchantment:'Enchantment',land:'Land'}[x]));return T.every(Boolean)?T.map(x=>x+(t[2]?'.mine':'')).join('/').replace(/^Permanent\.mine$/,'mine'):null});
    if(aims.some(x=>!x)||!ab&&!aims.length)return null;
    return[`C,${kind||'-'}${ab?'+'+ab:''},${(m[5]||'').toLowerCase()},${F.join('/')},,,${aims.join('+')},${from.join('/')},${m[3]?'O':''}`.replace(/,+$/,'')]}
  if((m=s.match(/^counter target (.+?) spell( with mana value \d+ or (?:less|greater))?(?: unless its controller pays \{(\d+|x)\})?$/i))&&!/^(?:creature|noncreature|instant or sorcery)$/i.test(m[1])&&!/^(?:white|blue|black|red|green|colorless|multicolored|legendary) .+ or /i.test(m[1])/* the color holds for both types: read below */){q=lnp(m[1]+' card'+(m[2]||''));return!q||q.other||q.who!=='A'||!q.flt||/[!:;,#@]|Land|token|cmd|atkr|blkr|tapped/.test(q.flt)||/\b(?:legendary|historic)\b.* or /i.test(m[1])?null:[`C,A,${(m[3]||'').toLowerCase()},${q.flt.replace(/\.Card\b/g,'')}`]}
  /* a card with the same name (request 35) */
  if(m=s.match(/^search your library for (a card|any number of cards|up to (?:two|three|four) cards) named ~,(?: reveal (?:it|them|that card|those cards),)? (?:and )?put (?:it|them|that card|those cards) (into your hand|onto the battlefield)(?:,? (?:and |then )?shuffle(?: your library)?)?$/i))return[`U,${/hand/.test(m[2])?'h':'b'},${/^a /i.test(m[1])?1:/any/.test(m[1])?9:ln(m[1].split(' ')[2])},namedSelf`];
  if(/^the ring tempts you$/i.test(s))return['rng'];
  /* tokens whose size is a count (request 44) */
  if(m=W0.match(/^(?:you )?create (an?|two|three|four|five|X) (tapped )?X\/X (.+? creature) tokens?(?: with ([a-z ,]+?))?$/i)){const g=cx;if(!g||!/^(x|n?[A-Za-z][\w./]*)$/.test(g))return null;const r=lcl(`create ${m[1]==='X'?'a':m[1]} 1/1 ${m[3]} token${m[4]?' with '+m[4]:''}`,X);if(!r||r.length!==1||!/^O,/.test(r[0])||/^x$/i.test(m[1]))return null;return[r[0]+(m[2]?',t':',')+`,size,${g}`]}
  if(m=s.match(/^play (an|two|three|up to two|up to three) additional lands? this turn$/i))return['xld,'+ln(m[1].replace(/^up to /i,''))];
  if(m=s.match(/^each player discards their hand(?:,| and) then draws (\w+) cards$/i))return(n=ln(m[1]))&&/^\d+$/.test(n)?['Q,9,A',`D,${n},A`]:null;
  if(m=s.match(/^each player draws (a|two|three) cards?, then discards (a|two|three) cards?$/i))return[`D,${ln(m[1])},A`,`Q,${ln(m[2])},A`];
  if(m=s.match(/^you (scry|surveil) (\d+)$/i))return[(m[1].toLowerCase()==='scry'?'w,':'v,')+m[2]];
  if(m=s.match(/^permanents you control gain (.+?) until end of turn$/i)){const k=lkw(m[1]);return k?[`B,0,0,${k},P*`]:null}
  if(m=s.match(/^reveal the top (\w+) cards of your library\. you may put (?:a|an) (.+?) card from among them into your hand(?:\.| and) (?:then )?put the rest (on the bottom of your library in (?:any|a random) order|into your graveyard)$/i)){n=ln(m[1]);q=lnp(m[2]+' card');return n&&/^\d+$/.test(n)&&q&&q.who==='A'&&!q.other&&!/[!:;,]/.test(q.flt)?[`dg,${n},1,hand,${/graveyard/i.test(m[3])?'gy':'bot'},${q.flt}`]:null}
  if(m=s.match(/^put target (.+?) card from your graveyard on top of your library$/i)){q=lnp(m[1]+' card');return q&&!/[!:;,]/.test(q.flt)?[`h,1,${/^permanent$/i.test(m[1])?'perm':q.flt==='caepl'?'':q.flt},t`]:null}
  if(m=s.match(/^search your library for a(?:n)? (basic )?(plains|island|swamp|mountain|forest) card and a(?:n)? (basic )?(plains|island|swamp|mountain|forest) card, put them onto the battlefield( tapped)?, then shuffle$/i)){const w=(b,t)=>(b?'Basic.':'')+t[0].toUpperCase()+t.slice(1).toLowerCase();return[w(m[1],m[2]),w(m[3],m[4])].map(t=>`R,1,b,${t}${m[5]?'':',u'}`)}
  // the controller of the destroyed or exiled permanent searches (R with Z)
  if(m=s.match(/^((?:destroy|exile) target [^.]+)\. (?:its|that (?:creature|land|permanent|artifact|enchantment)'s) controller may search their library for a basic land card, put it onto the battlefield( tapped)?, then shuffle(?:\. you may search your library for a basic land card, put it onto the battlefield( tapped)?, then shuffle)?$/i)){const r=lcl(m[1],X);return r&&r.length===1&&/^K,[^,]*,[dx],1,/.test(r[0])?[r[0],`R,1,b,Basic,${m[2]?'':'u'},Z`,...(/\. you may search/i.test(s)?[`R,1,b,Basic,${m[3]?'':'u'}`]:[])]:null}
  if(m=s.match(/^(destroy|exile) (two|three|four|five|six) target ([^.]+)$/i)){const w=m[3].split(/ (and|or) /);q=lnp('target '+m[3].replace(/\b(creatures|artifacts|enchantments|lands|permanents|planeswalkers)\b/gi,x=>x.slice(0,-1)));return w.length<4&&q&&q.who!=='Y'&&!q.other&&!/another|other|different/.test(m[3])?[`K,${q.ts},${/des/i.test(m[1])?'d':'x'},${ln(m[2])},,${F(q)}${q.who==='O'?',O':''}`]:null}
  /* "~ deals N damage to each of (up to) two targets / target creatures": K,TYPES,#N,COUNT (the picker allows 0 to COUNT) */if(m=s.match(/^(?:~|it|this creature) deals (\d+) damage to each of (?:up to )?(two|three|four) (targets|target (.+?))$/i)){const n=ln(m[2]);if(!n)return null;if(m[3].toLowerCase()==='targets')return[`K,cpf,#${m[1]},${n},,`];if(/\bother\b|you control|opponents? control/i.test(m[4]))return null;const w=m[4].replace(/creatures and\/or planeswalkers/i,'creature or planeswalker').replace(/s$/,'');q=lnp('target '+w);return q&&q.who!=='Y'&&!/[!:;,]/.test(q.flt)?[`K,${q.ts},#${m[1]},${n},,${/^(Creature|Planeswalker|Creature\/Planeswalker)$/.test(q.flt)?'':q.flt}`]:null}
  if(m=s.match(/^return (?:up to )?(two|three|four|five|six) target ([^.]+?) to their owners' hands$/i)){if(/graveyard|other/.test(m[2]))return null;q=lnp('target '+m[2].replace(/s$/,''));return q&&q.who!=='Y'?[`K,${q.ts},h,${ln(m[1])},,${F(q)}${q.who==='O'?',O':''}`]:null}
  if(m=s.match(/^~ deals (\d+|x) damage to each creature (without flying |with flying )?and each planeswalker$/i))return[`W,cp,#${m[1].toLowerCase()},A,${m[2]?`Creature.${/out/.test(m[2])?'nofly':'fly'}/Planeswalker`:''}`];
  if(/^destroy all creatures you don't control and all planeswalkers you don't control$/i.test(s))return['W,cp,d,O,'];
  // "Destroy target artifact. Create X tokens, where X is that artifact's mana value": the value of the target (Tm), not of an event
  if(m=s.match(/^((?:destroy|exile) target (artifact|enchantment|creature|permanent|planeswalker|nonland permanent)\.(?: it can't be regenerated\.)?) (.+ that (\w+)'s (mana value|power|toughness))$/i)){if(m[2].split(' ').pop().toLowerCase()!==m[4].toLowerCase())return null;const r=lcl(m[1],X),z=lcl(m[3].replace(/that \w+'s (mana value|power|toughness)$/i,"the target's $1"),X);return r&&z&&z.length===1&&!/,T(,|$)/.test(z[0])?[...r,...z]:null}
  if(/^~ gains indestructible until end of turn\. tap (?:it|~)$/i.test(s))return['b,0,0,I','tps'];
  if(/^(?:~|it) becomes an artifact creature until end of turn$/i.test(s))return['anv,S'];
  if(m=s.match(/^~ deals (\d+) damage to (?:itself|~)$/i))return['dsl,'+m[1]];if(/^double ~'s power and toughness until end of turn$/i.test(s))return['dpw,S,b'];
  if(/^target creature deals damage to itself equal to its power$/i.test(s))return['K,c,#Tp,1'];
  if(m=s.match(/^untap (?:up to )?(two|three|four|five) target (lands|creatures|artifacts|permanents)$/i))return[`ut,${{lands:'Land',creatures:'Creature',artifacts:'Artifact',permanents:''}[m[2].toLowerCase()]},${ln(m[1])}`];
  return undefined}
/* request 287: one effect for every permanent of a player: "destroy all creatures target opponent controls", "~ deals 4 damage to target player
   or planeswalker and each creature that player or that planeswalker's controller controls" (apc,ACTS,FILTER,WHO) */
function lboard(s,X){
  s=s.trim().replace(/\s*[.]$/,'');let m,act,f,who;
  const TP={'target player':'T','target opponent':'To'},FLT=x=>{const q=lnp(x);return q&&!q.other&&q.who==='A'&&!/[!:;#,+*]/.test(q.flt)&&!/\btarget|chosen\b/.test(x)?(q.flt==='Creature'?'':q.flt||'Permanent'):null};
  const amt=x=>/^x$/i.test(x)?'x':/^\d+$/.test(x)?x:null;
  if(m=s.match(/^~ deals (\d+|x) damage to target (player|opponent)( or planeswalker)? and (?:(\d+|x) damage to )?each (.+?) (?:that player|they|that player or that planeswalker's controller) controls?$/i)){
    if(!!m[3]!==/planeswalker's controller controls?$/i.test(s))return null;
    f=FLT(m[5]);const a=amt(m[1]),b=amt(m[4]||m[1]);if(f==null||a==null||b==null)return null;
    return m[3]?[`K,${/opp/i.test(m[2])?'Fp':'fp'},#${a},1,,`,`apc,#${b},${f},V`]:[`L,${a},${/opp/i.test(m[2])?'To':'T'},d`,`apc,#${b},${f},U`];
  }
  if(m=s.match(/^(this turn|until your next turn), (each .+ enters with .+)$/i)){const r=lstat0(m[2].replace(/^./,x=>x.toUpperCase()),{});return r?.fx?.length===1&&/^N:xe,/.test(r.fx[0])?[`emb,{Emblem ${X?.n||'Effect'}~~~~Emblem~${r.fx[0].replace(/,/g,'\u201a').replace(/:/g,'\u00a6')},,${/^this/i.test(m[1])?'t':'u'}`]:null}
  const who0=s.match(/\b(target (?:player|opponent)) controls\b/i);if(!who0||(s.match(/\btarget\b/gi)||[]).length!==1)return null;
  who=TP[who0[1].toLowerCase()];s=s.replace(who0[0],'TPC');
  if(m=s.match(/^(?:(you gain) (\d+) life|(draw) a card) for each (.+?) TPC$/i)){f=FLT(m[4]);return f==null?null:['ply,'+who,m[3]?`D,tn.${f||'Creature'},Y`:`H,tn.${f||'Creature'}${m[2]==='1'?'':'*'+m[2]}`]}
  if(m=s.match(/^(?:each )?(.+?) TPC (can't block|attacks?) this turn( if able)?$/i)){if(/^c/i.test(m[2])===!!m[3])return null;f=FLT(m[1]);return f==null?null:[`apc,p/0/0/${m[3]?'A':'j'},${f},${who}`]}
  if(m=s.match(/^(?:each |all )?(.+?) TPC phases? out$/i)){if(LPHASE)return null;f=FLT(m[1]);return f==null?null:[`apc,o,${f},${who}`]}
  if(m=s.match(/^(destroy|exile|tap|untap|goad|gain control of) (?:all|each) (.+?) TPC$/i)){act={destroy:'d',exile:'x',tap:'t',untap:'u',goad:'g','gain control of':'S'}[m[1].toLowerCase()];f=FLT(m[2])}
  else if(m=s.match(/^return (?:all|each) (.+?) TPC to (?:their|its) owner(?:'s|s') hands?$/i)){act='h';f=FLT(m[1])}
  else if(m=s.match(/^~ deals (\d+|x) damage to each (.+?) TPC$/i)){act='#'+amt(m[1]);f=FLT(m[2])}
  else if(m=s.match(/^put (a|two|three) (\+1\/\+1|-1\/-1|stun) counters? on each (.+?) TPC$/i)){act=`c/${{'+1/+1':'p1','-1/-1':'m1',stun:'stun'}[m[2]]}/${{a:1,two:2,three:3}[m[1].toLowerCase()]}`;f=FLT(m[3])}
  else if((m=s.match(/^(?:each )?(.+?) TPC gets? ([+-])(\d+|x)\/([+-])(\d+|x)(?: and gains? (.+?))? until end of turn$/i))){
    const k=m[6]?lkw(m[6]):'',v=(g,n)=>(g==='-'?'-':'')+n.toLowerCase();if(k==null||/[/+]/.test(k))return null;
    f=FLT(m[1]);act=m[2]==='-'&&m[4]==='-'&&m[3]===m[5]&&!k?'-'+m[3].toLowerCase():`p/${v(m[2],m[3])}/${v(m[4],m[5])}${k?'/'+k:''}`;
  }
  return act&&f!=null&&!/null/.test(act)?[`apc,${act},${f},${who}`]:null;
}
/* requests 289 and 290 and a few instructions the engine already has */
function lmore(s,X){
  // "destroy up to six target nonland permanents": the same target as with three, only more of them
  {const m=s.match(/^((?:destroy|exile|return|tap) )up to (four|five|six|seven|eight) (target .+)$/i),r=m&&lcl0(m[1]+'up to three '+m[3],X);
    if(m)return r&&r.length===1&&/^[Kt],[^,]*,[^,]*,3,/.test(r[0])?[r[0].replace(/^([Kt],[^,]*,[^,]*,)3,/,(w,a)=>a+ln(m[2])+',')]:null}
  // "for each opponent, you create a 2/1 red Warrior creature token": as many as there are opponents
  {const m=s.match(/^for each opponent, (?:you )?(create an? .+? token(?: with .+)?)$/i),r=m&&!/\b(?:that|they|their)\b/i.test(m[1])&&lcl0(m[1],X);
    if(r&&r.length===1&&/^O,1,/.test(r[0]))return['O,eo,'+r[0].slice(4)]}
  s=s.trim().replace(/\s*[.]$/,'');let m;
  const F=(x,bad)=>{const q=lnp(x);return q&&!q.other&&q.who==='A'&&!/[!:;#,+*]/.test(q.flt)?q.flt||'Permanent':null},N={a:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
  if(m=s.match(/^(tap )?(?:up to one )?target ([a-z ]+?)(?:\. (?:it|that \w+))? doesn't untap during its controller's next untap step$/i)){
    if(/^creature\b/i.test(m[2])||!!m[1]!==/\. /.test(s))return null;
    const f=F(m[2]);return f?[`fz,${m[1]?'':'n'},${f==='Permanent'?'perm':f}`]:null}
  if(m=s.match(/^untap up to one target (creature|land|artifact) and up to one target (creature|land|artifact)$/i))return[1,2].map(k=>'ut,'+m[k][0].toUpperCase()+m[k].slice(1));
  if(/^reveal the top card of your library and put (?:it|that card) into your hand$/i.test(s))return['rvt,,hand'];
  if(m=s.match(/^exile the top (?:card|(\w+) cards) of (your|target player's|target opponent's) library$/i)){const n=m[1]?N[m[1].toLowerCase()]||(/^x$/i.test(m[1])?'x':0):1;return n&&!X?.imp&&(LWAY==='?'||!X?.part&&(!LINKED||!/^your/i.test(m[2])))?[`I,${n},${/^your/i.test(m[2])?'Y':'T'},x`]:null}
  if(m=s.match(/^target (player|opponent) draws (a|two|three|four) cards?,? then discards (a|two|three|four) cards?$/i))return/opp/i.test(m[1])?null:[`D,${N[m[2].toLowerCase()]},T`,`Q,${N[m[3].toLowerCase()]},U`];
  if(m=s.match(/^~ deals x damage to each of up to (two|three|four|five|six) targets$/i))return[`K,cpf,#x,${N[m[1].toLowerCase()]},,`];
  if(m=s.match(/^~ deals (\d+) damage to each of up to (six|seven|eight|ten) targets$/i))return[`K,cpf,#${m[1]},${N[m[2].toLowerCase()]},,`];
  return null;
}
// the same for several sentences that belong together
function lmoreAll(t){
  let m;
  // "Untap all creatures you control. Those creatures get +1/+1 until end of turn."
  if(m=t.match(/^((?:Untap|Tap) all creatures you control)\. (?:Those creatures|They) ((?:get|gain) [^.]+ until end of turn)\.?$/i)){const a=leffAll(m[1]+'.'),b=leffAll('Creatures you control '+m[2]+'.');return a.ok&&b.ok&&a.fx.length&&b.fx.length&&!a.cnd&&!b.cnd?{fx:[...a.fx,...b.fx],ok:1,cnd:''}:null}
  if((m=t.match(/^if ([^,]+), (reveal the top card of your library .+)$/i))){const c=lasl(m[1]),r=c&&!/^[?>]/.test(c)?lmoreAll(m[2]):null;return r&&!r.pay?{...r,cnd:'?'+c}:null}
  if(/ for each [^.]+ target (?:player|opponent) controls\.?$/i.test(t)&&!/\. /.test(t)){const b=lboard(t);if(b)return{fx:b,ok:1,cnd:''}}
  // "reveal the top card … put it into your hand. You lose life equal to its mana value."
  if(m=t.match(/^(you may )?reveal the top card of your library and put (?:it|that card) into your hand\. (if you do, )?(.+)$/i)){
    if(!!m[1]!==!!m[2])return null;
    const V="(?:its|that card's|the card's) mana value",x=m[3].replace(/\.$/,'');let r=null,k;
    if(k=x.match(new RegExp('^(you|each opponent) (lose|gain)s? life equal to '+V+'$','i')))r=/^g/i.test(k[2])?(/^you/i.test(k[1])?['H,mvShown']:null):['L,mvShown,'+(/^you/i.test(k[1])?'Y':'O')];
    else if(new RegExp('^each opponent loses X life and you gain X life, where X is '+V+'$','i').test(x))r=['L,mvShown,O','H,mvShown'];
    return r?{fx:['rvt,,hand',...r],ok:1,cnd:'',...(m[1]?{pay:'~|'}:{})}:null;
  }
  // "reveal the top card … If it's a creature card, put it into your hand. Otherwise, you may put it on the bottom …"
  if(m=t.match(/^reveal the top card of your library\. If it's an? ([^,.]+? card(?: with mana value \d+ or less)?), (you may )?put it (onto the battlefield(?: tapped)?|into your hand)\.(?: Otherwise, (you may )?put it (into your hand|into your graveyard|on the bottom of your library)\.)?$/i)){
    const q=lnp(m[1]),Z=x=>/^onto/i.test(x)?/tapped/.test(x)?'bft':'bf':/hand/.test(x)?'hand':/grave/.test(x)?'gy':'bot';
    if(!q||q.other||q.who!=='A'||!q.flt||/[!:;#,+*]/.test(q.flt))return null;
    return{fx:[`rvt,${q.flt.replace(/\.Card\b/g,'')},${Z(m[3])}${m[2]?'?':''}${m[5]?','+Z(m[5])+(m[4]?'?':''):''}`],ok:1,cnd:''};
  }
  // several tokens that leave again: "Create two 3/1 red Elemental creature tokens with haste. Exile them at the beginning of the next end step."
  if(m=t.match(/^(Create) (an?|two|three|four|five|x) ([^.]+? creature) tokens?( with [^."]+)?\.(?: (?:They|Those tokens|It|That token) gains? haste\.)?((?: (?:Sacrifice|Exile) (?:them|those tokens|it|that token) at the beginning of the next end step\.))$/i)){
    const gain=/\. (?:They|Those tokens|It|That token) gains? haste\./i.test(t),r=leffAll(`Create a ${m[3]} token${m[4]?m[4]+(gain?(/,/.test(m[4])?', and haste':' and haste'):''):gain?' with haste':''}.${m[5].replace(/them|those tokens|that token/i,'it')}`),n={a:1,an:1,two:2,three:3,four:4,five:5,x:'x'}[m[2].toLowerCase()];
    return r.ok&&!r.cnd&&!r.pay&&r.fx.length===1&&/^O,1,.*,Y,[xs]/.test(r.fx[0])?{fx:[r.fx[0].replace(/^O,1,/,`O,${n},`)],ok:1,cnd:''}:null;
  }
  if(m=t.match(/^(Until end of turn, ~ becomes .+ that's still a planeswalker\.) Prevent all damage that would be dealt to (?:him|her|~|it) this turn\.$/)){const r=leff(m[1]);return r.ok&&!r.cnd&&!r.pay&&r.fx.length?{fx:[...r.fx,'pvn,S,*'],ok:1,cnd:''}:null}
  return null;
}
function lcl0(s,X){if(/gtspec/.test(s))return lgrantE(s,X);{const b=lboard(s,X)||lmore(s,X);if(b)return b}
  s=s.trim().replace(/\s*[.]$/,'').replace(/^(then|and|also) /i,'').replace(/^you may /i,'');let m,q,n;const L=s.toLowerCase();
  {const r=lplay(s,X);if(r!==undefined)return r}
  // lane: white-blue creatures
  // "for each opponent, destroy up to one target X that player controls": one target per opponent (K count eo)
  if(m=s.match(/^for each opponent, (.+ up to one target .+?) that (?:player|opponent) controls( until ~ leaves the battlefield)?$/i)){const r=lcl0(m[1]+' an opponent controls'+(m[2]||''),X);if(!r||r.length!==1||!/^K,[^,]*,[^,]*,1,/.test(r[0]))return null;const z=r[0].split(',');z[3]='eo';z[6]='';return[z.join(',').replace(/,+$/,z[7]?'$&':'')]}
  if(m=s.match(/^(~ (?:gains|gets) .+? until end of turn)\. tap (?:it|~)$/i)){const r=lcl0(m[1],X);return r&&r.length===1&&/^b,/.test(r[0])?[r[0],'tps']:null}
  // lane: black-red creatures
  // lane: green, multicolor and colorless creatures
  // lane: white, blue and black spells
  // lane: red, green and multicolor spells
  // lane: other permanents
  /* "create a 1/1 white Soldier creature token, then attach ~ to it" */{const m=s.match(/^(create an? [^.]+? token(?: with [a-z ]+)?)(?:, then| and) attach ~ to it$/i);if(m){const r=lcl(m[1],X);return r?.length===1&&/^O,1,/.test(r[0])?[...r,'atl']:null}}
  {let q,r;
    /* "target creature gains haste until end of turn and can't be blocked this turn": the pump with keyword 0 (unblockable) */if(q=s.match(/^(target .+? (?:gains|gets) .+? until end of turn) and can't be blocked this turn$/i)){r=lcl(q[1],X);if(r?.length===1&&/^p,/.test(r[0])){const a=r[0].split(',');a[3]=(a[3]||'')+'0';return[a.join(',')]}return null}
    /* "reveal cards until you reveal a creature card, put it into your hand, the rest on the bottom" */if(q=s.match(/^reveal cards from the top of your library until you reveal (?:a|an) (.+?) card\. put that card into your hand and (?:the rest|all other cards revealed this way) on the bottom of your library in (?:a random|any) order$/i)){r=lnp(q[1]+' card');return r&&r.flt&&!/[!:;,#@]|caepl/.test(r.flt)?[`du,${r.flt}`]:null}
    /* "target 1/1 creature gets …" */if(q=s.match(/^target (\d+)\/(\d+) creature (gets .+)$/i)){r=lcl('target creature '+q[3],X);if(r?.length===1&&/^p,[^,]*,[^,]*(,[^,]*)?$/.test(r[0])){const a=r[0].split(',');while(a.length<4)a.push('');return[a.join(',')+`,,pw${q[1]}.pl${+q[1]+1}.tg${q[2]}.tq${+q[2]+1}`]}return null}
    /* "mill four cards. You may put a creature card from among them into your hand" */if(q=s.match(/^mill (\w+) cards\. (?:then )?(?:you may )?put (?:a|an) (?:(.+?) )?card (?:from among (?:them|those cards|the milled cards)|milled this way) into your hand$/i)){const n=ln(q[1]);r=q[2]?lnp(q[2]+' card'):{flt:''};if(!n||!r||/[!:;,#@]/.test(r.flt))return null;return[`I,${n},Y`,`pk,ml,${/^permanent$/i.test(q[2]||'')?'perm':r.flt==='caepl'?'':r.flt},1,hand`]}
    /* "destroy target creature. Its controller creates a 3/3 token" (player C) */if(q=s.match(/^((?:destroy|exile) target [^.]+)\. (?:its|that \w+'s) controller (creates [^.]+ tokens?(?: with [a-z ,]+)?)$/i)){const a=lcl(q[1],X),b=lcl(q[2].replace(/^creates/i,'create'),X);return a?.length===1&&/^K,/.test(a[0])&&b?.length===1&&/^O,[^,]*,.*,Y$/.test(b[0])?[a[0],b[0].replace(/,Y$/,',C')]:null}
    /* "enchanted creature gets +1/-1 until end of turn" */if(q=s.match(/^(?:enchanted|equipped) creature gets ([+-]\d+)\/([+-]\d+)(?: and gains (.+?))? until end of turn$/i)){const k=q[3]?lkw(q[3]):'';return k==null?null:[`b,${q[1].replace('+','')},${q[2].replace('+','')},${k},X`]}
    /* "look at the top X cards of your library, where X is …. Put one of them into your hand and the rest on the bottom" */if(q=s.match(/^look at the top X cards of your library, where X is ([^.]+)\. put (one|two) of (?:them|those cards) into your hand and the rest (on the bottom of your library in (?:any|a random) order|into your graveyard)$/i)){const c=lcount(q[1]);return c?[`dg,${c},${ln(q[2])},hand,${/graveyard/i.test(q[3])?'gy':'bot'}`]:null}
    /* "look at the top card of your library. If it's a land card, you may put it onto the battlefield tapped": the card stays on top otherwise */if(q=s.match(/^(?:look at|reveal) the top card of your library\. if (?:it's|that card is) an? (.+?)(?: card)?, you may (?:reveal (?:it|that card) and )?put (?:it|that card) (into your hand|onto the battlefield( tapped)?)(?:\. (?:otherwise|if you don't(?: put (?:it|that card|the card) (?:into your hand|onto the battlefield))?), (you may )?put (?:it|that card) (on the bottom of your library|into your graveyard))?$/i)){if(q[4])return null;r=lnp(q[1]+' card');if(!r||!r.flt||/[!:;,@]/.test(r.flt))return null;const bf=/battlefield/i.test(q[2]);return[`dg,1,1,${bf?'bf':'hand'},${q[5]?/grave/i.test(q[5])?'gy':'bot':'top'},${/^permanent$/i.test(q[1])?'perm':r.flt==='caepl'?'':r.flt}${q[3]?',t':''}`]}
    if(q=s.match(/^look at target (player|opponent)'s hand$/i))return['lookHand,'+(/player/i.test(q[1])?'T':'O')];
    {const g=lgy(s)||lgyLim(s);if(g)return X.imp?null:[g]}
    if(/^exile (?:all cards from target player's graveyard|target player's graveyard)$/i.test(s))return['G,P'];
    {let g;const F=x=>{const q=lnp(x);return q&&!q.other&&q.who==='A'&&q.flt&&!/[!:;#,+*]/.test(q.flt)?q.flt.replace(/\.Card\b/g,''):null};
     if(/^exile (?:all cards from )?(?:all opponents' graveyards|each opponent's graveyard)$/i.test(s))return['G,O'];
     if((g=s.match(/^exile all (.+ cards) from (target player's graveyard|all graveyards|all opponents' graveyards|each opponent's graveyard)$/i))){const f=F(g[1]);return f?['G,'+(/^target/i.test(g[2])?'P':/^all g/i.test(g[2])?'A':'O')+','+f]:null}}
    if(/^shuffle (?:~ and your graveyard|your graveyard and ~) into (?:their owner's|its owner's|your) library$/i.test(s))return['shuffleGY,Y,self'];
    /* "return target creature card from your graveyard to the battlefield. It gains haste. Exile it at the beginning of the next end step" */if(q=s.match(/^return (target .+? card) from your graveyard to the battlefield\. (?:it|that creature) gains haste(?: until end of turn)?\. (?:exile it at the beginning of the next end step|at the beginning of the next end step, exile it)$/i)){r=lcl(`return ${q[1]} from your graveyard to the battlefield`,X);return r?.length===1&&/^J,1,Y,[^,]+$/.test(r[0])?[r[0]+',he']:null}
    /* "target Beast creature you control fights target creature an opponent controls" */if(q=s.match(/^target (\w+) creature you control fights target creature (?:you don't control|an opponent controls)$/i)){r=lnp('a '+q[1]+' creature');return r&&/^[A-Z][a-z]+(\.Creature)?$/.test(r.flt)?['F,C,'+r.flt]:null}
    if(q=s.match(/^~ becomes (a \d+\/\d+ .+?creature(?: with [a-z ,]+?)?) until end of turn and can't be blocked this turn$/i)){r=lcl(`~ becomes ${q[1]} until end of turn`,X);if(r?.length===1&&/^an,/.test(r[0])){const a=r[0].split(',');a[2]=(a[2]||'')+'0';return[a.join(',')]}return null}
  }
  /* "the Ring tempts you" (request 33): rng chooses the Ring-bearer, makes it legendary and grows the Ring's abilities */if(/^the ring tempts you$/i.test(s))return['rng'];
  /* "amass Zombies N" / "amass Orcs N" / "amass N" (War of the Spark: Zombies) (request 38): amass,N,TYPE puts counters on the Army you have, else makes a 0/0 Army first */{const q=s.match(/^amass (?:(zombies|orcs) )?(\d+|x)$/i);if(q)return['amass,'+q[2].toLowerCase()+','+(/orc/i.test(q[1]||'')?'Orc':'Zombie')]}
  /* "~ deals N damage divided as you choose among one or two targets" (request 30): divide,N,LIMIT; "any number of targets" divide,N. Only any target: restricted sets ("target creatures") stay manual, as does "divided evenly" */{const q=s.match(/^~ deals (\d+|x) damage divided as you choose among (one or two|one, two, or three|any number of|up to (?:two|three|four|five|six|seven|eight)) targets$/i);if(q){const L={'one or two':'2','one, two, or three':'3','any number of':''}[q[2].toLowerCase()]??ln(q[2].toLowerCase().replace(/^up to /,''));if(L!=null)return['divide,'+q[1].toLowerCase()+(L?','+L:'')]}}
  /* engine requests 28, 29, 31, 34, 35 (Card-learning-engine.md): "you and target opponent each draw N" D,N,T,both; "… discards N cards at random" Q,N,W,r; "put target card from a graveyard on the bottom of its owner's library" h,1,F,bottom,A; "tap up to N target creatures" t,c,,N (freeze when they don't untap); "search your library for a card named ~, reveal it, put it into your hand, then shuffle" U,h,1,namedSelf */{let q;
    if(q=s.match(/^target (player|opponent) draws (a|one|two|three|four|x|\d+) cards? and loses (\d+|x) life$/i)){const n=ln(q[2]==='a'?'one':q[2]);if(n)return['D,'+n+',T','L,'+q[3].toLowerCase()+',U']}/* the same player: U is the player targeted earlier in the ability */
    if(q=s.match(/^you and target (?:opponent|player) each draw (a|one|two|three|four|five|x) cards?$/i)){const n=ln(q[1]==='a'?'one':q[1]);if(n)return['D,'+n+',T,both']}
    /* requests 236, 237: "that player exiles a card from their hand / graveyard"; "permanents your opponents control lose hexproof and indestructible until end of turn" */
    if(q=s.match(/^(target player|target opponent|each opponent|each player|that player|defending player|you) exiles? (a|an|one|two|three) cards? from (?:their|your) (hand|graveyard)$/i)){const n=ln(/^an?$/i.test(q[2])?'one':q[2]),w={'target player':'T','target opponent':'T','each opponent':'O','each player':'A','that player':'X','defending player':'F',you:'Y'}[q[1].toLowerCase()];return[`Q,${n},${w},${q[3].toLowerCase()==='hand'?'x':'g'}`]}
    if(q=s.match(/^(all )?(creatures|permanents|nonland permanents|creatures and vehicles)( your opponents control)? lose (hexproof|indestructible|hexproof and indestructible) until end of turn$/i)){if(!q[1]===!q[3])return null;const K=(/hexproof/i.test(q[4])?'X':'')+(/indestr/i.test(q[4])?'I':'');return[`lka,${K},${{creatures:'Creature',permanents:'','nonland permanents':'nonLand','creatures and vehicles':'Creature/Vehicle'}[q[2].toLowerCase()]},${q[3]?'O':'A'}`]}
    if(/^players can't search libraries this turn$/i.test(s))return['sno'];
    if(q=s.match(/^(target player|target opponent|each opponent|each player|you) discards? (a|one|two|three|x) cards? at random$/i)){const n=ln(q[2]==='a'?'one':q[2]),w={'target player':'T','target opponent':'T','each opponent':'O','each player':'A',you:'Y'}[q[1].toLowerCase()];if(n&&w)return['Q,'+n+','+w+',r']}
    if(q=s.match(/^discard (a|one|two) cards? at random$/i)){const n=ln(q[1]==='a'?'one':q[1]);if(n)return['Q,'+n+',Y,r']}
    if(q=s.match(/^put target (?:(creature|artifact|land|instant|sorcery|enchantment|permanent|nonland|instant or sorcery) )?card from (a|your|an opponent's) graveyard on the bottom of (?:its owner's|your) library$/i)){if(/opponent/i.test(q[2]))return null;const F={creature:'Creature',artifact:'Artifact',land:'Land',instant:'Instant',sorcery:'Sorcery',enchantment:'Enchantment',permanent:'Permanent',nonland:'nonLand','instant or sorcery':'Instant/Sorcery'}[(q[1]||'').toLowerCase()]||'';return['h,1,'+F+',bottom,'+(/your/i.test(q[2])?'Y':'A')]}
    if(q=s.match(/^tap up to (two|three|four|five) target (creatures|permanents|artifacts or creatures)(?:\. (?:those creatures|they) don't untap during their controllers?'s? next untap steps?)?$/i)){const n=ln(q[1]),ts={creatures:'c',permanents:'caepl','artifacts or creatures':'ac'}[q[2].toLowerCase()];if(n&&ts)return['t,'+ts+',,'+n+(/untap/i.test(s)?',freeze':'')]}
    if(/^search your library for a card named ~, reveal it, put it into your hand, (?:then|and) shuffle$/i.test(s))return['U,h,1,namedSelf']}
  /* "(you may) have it deal 1 damage to any target", "have target opponent discard a card", "have Ally creatures you control gain flying": the same as the plain sentence (it deals …); the verb takes -s unless the subject is plural */{const q=s.match(/^have (.+?) (deal|fight|get|gain|lose|discard|mill|sacrifice)\b(.*)$/i);if(q&&!/\bhave\b/i.test(q[1])){const pl=/(?:creatures|allies|permanents|tokens) you control$|^(?:all|other) /i.test(q[1]);const v=pl?q[2]:q[2]+'s';const r=lcl0(q[1].replace(/^(he|she)$/i,'it')+' '+v+q[3],X);if(r&&r.length&&!r.some(y=>/^\?/.test(y)))return r}}
  /* "another target creature (you control)": the same as "target …"; the target filter gets .oth, so ~ can't be chosen (request 40). Only one target in the sentence and one effect with a known filter slot */{if(/\banother target\b/i.test(s)&&(s.match(/\btargets?\b/gi)||[]).length===1&&!/\bother\b/i.test(s.replace(/\banother target\b/i,''))){const r=lcl0(s.replace(/\banother target\b/i,'target'),X);if(r&&r.length&&!r.some(y=>/^\?/.test(y))){const FI={p:5,K:5,P:3,h:2,k:2};let k=0;const o=r.map(y=>{const a=y.split(','),i=FI[a[0]];if(i==null)return y;k++;while(a.length<=i)a.push('');if(a[0]==='p'&&a[4]&&!/^[JZ]$/.test(a[4])){a[5]=a[5]?a[4]+'.'+a[5]:a[4];a[4]=''}a[i]=a[i]?a[i].split('/').map(x=>x+'.oth').join('/'):'oth';return a.join(',')});if(k===1)return o}}}
  /* "~ deals damage to target creature equal to the number of lands you control" (Stonefury), "~ deals damage equal to the number of … to target …": the same as "deals X damage to …, where X is the number of …" */{const q=s.match(/^(~|it) deals damage to (.+?) equal to (the number of .+)$/i)||s.match(/^(~|it) deals damage equal to (the number of .+?) to ((?:target|any|each) .+)$/i);if(q&&!/ and |, /.test(q[0].replace(/\(.*?\)/g,''))){const t=/^the number/i.test(q[2])?q[3]:q[2],w=/^the number/i.test(q[2])?q[2]:q[3];const r=lcl0(q[1]+' deals X damage to '+t+', where X is '+w,X);if(r&&!r.some(y=>/^\?/.test(y)))return r}}
  /* "draw three cards, then put two cards from your hand on top of your library in any order" (Brainstorm): D then pt */if(m=s.match(/^draw (two|three|four) cards, then put (a|one|two|three) cards? from your hand on top of your library(?: in any order)?$/i))return['D,'+ln(m[1])+',Y','pt,'+ln(m[2])];
  /* "each player discards their hand, then draws seven cards", "each opponent sacrifices X, then sacrifices Y": both halves with the same subject (not a target player: no one chooses the player for D) */{const q=s.match(/^(each player|each opponent) (.+?)(?:, then | and )((?:draws?|discards?|sacrifices?|mills?|loses?|gains?) .+)$/i);if(q){const A=lcl0(q[1]+' '+q[2],X),B=lcl0(q[1]+' '+q[3],X);if(A&&B&&![...A,...B].some(y=>/\?/.test(y)))return[...A,...B]}}
  /* "Until end of turn, target creature gets +1/+1 and gains trample" = "… until end of turn" */if((m=s.match(/^until end of turn, ((?:(?:up to one )?target creature|creatures you control|target creature you control) (?:gets?|gains?) [^"]+)$/i))&&!/\buntil\b|\bthis turn\b/i.test(m[1])){let w=m[1],q2;if(q2=w.match(/^(.+? gets? [+−-]\d+\/[+−-]\d+) for each (.+?) and gains? (.+)$/i))w=`${q2[1]} and gains ${q2[3]} until end of turn for each ${q2[2]}`;else if(q2=w.match(/^(.+?) gains? ([a-z ,]+?) and gets? ([+−-]X\/[+−-][X\d]+)(, where X is .+)$/i))w=`${q2[1]} gets ${q2[3]} and gains ${q2[2]} until end of turn${q2[4]}`;else w+=' until end of turn';return lcl(w,X)}
  const tail=(re)=>{const r=s.match(re);return r};
  /* request 268: a certain place in the library, chosen by the owner where the text says so. The target is read as for "destroy". */
  {const own="(?:their choice of )?the top or(?: the)? bottom of their library",two='into their library second from the top or on the bottom',
    k=s.match(/^put (.+?) into (?:its owner's|your) library (second|third) from the top$/i),q=!k&&s.match(new RegExp(`^(?:the owner of (.+?)|(.+?)'s owner) puts it (?:on (${own})|(${two}))$`,'i'));
    if(k||q){
      const what=k?k[1]:q[1]||q[2],how=k?(k[2].toLowerCase()==='third'?'y3':'y2'):q[3]?'yT':'yB';
      if(k&&/^(?:~(?: from your graveyard)?|it)$/.test(what))return['tlb,'+how[1]+(what==='it'?',I':'')];
      if(!/\btarget /i.test(what)||/\bspell\b|graveyard/i.test(what))return null;
      const r=lcl('destroy '+what,X);
      if(/\b(?:an)?other\b/i.test(what)&&!/\both\b/.test(r?.[0]||''))return null;
      return r?.length===1&&/^K,[a-z]+,d(?:,|$)/.test(r[0])?[r[0].replace(/^(K,[a-z]+),d/,'$1,'+how)]:null}
    if(m=s.match(/^put (~|it) on the top or bottom of its owner's library$/i))return['tlb,T'+(m[1]==='~'?'':',I')]}
  if(m=s.match(/^~ deals (\d+|that much) damage to that creature$/i))return['sj,#'+(/^\d/.test(m[1])?m[1]:'@')];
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
  // damage, then "if ~ was kicked, it deals M damage instead": amount kM/N (Burst Lightning, Cinderclasm)
  if(m=s.match(/^(.+? deals (\d+) damage (to [^.]+?))\. if (?:it|~) was kicked, (?:it|~) deals (\d+) damage( to [^.]+?)? instead$/is)){if(m[5]&&m[5].trim().toLowerCase()!==m[3].toLowerCase())return null;const r=lcl(m[1],X);if(!r||!r.length)return null;const K=`k${m[4]}/${m[2]}`;let hit=0;const o=r.map(x=>{const z=x.split(',');for(let j=1;j<z.length;j++){if(z[j]==='#'+m[2]){z[j]='#'+K;hit++}else if(j===1&&z[0]==='L'&&z[1]===m[2]){z[1]=K;hit++}}return z.join(',')});return hit===r.length?o:null}
  // the same for effects on many creatures or with a sentence after it: every damage effect in the first part gets the mark (W …,,X)
  if(m=s.match(/^(.+? deals? .+? damage to .+?)\. if (?:that creature(?: or planeswalker)?|that permanent|(?:a|the) (?:creature|permanent) dealt damage this way) would die this turn, exile it instead(?:\. (.+))?$/is)){
    const r=lcl(m[1],X),r2=m[2]?lcl(m[2],X):[];if(r?.length&&r2){
    let hit=0;const o=r.map(x=>{const z=x.split(',');
      if(/^K,[^,]*c/.test(x)&&/^#/.test(z[2])){while(z.length<8)z.push('');if(!z[7]){z[7]='X';hit++;return z.join(',')}}
      if(z[0]==='W'&&/^#/.test(z[2])){while(z.length<7)z.push('');if(!z[6]){z[6]='X';hit++;return z.join(',')}}
      return x});
    if(hit===r.filter(x=>/^[KW],/.test(x)).length&&hit)return[...o,...r2]}}
  // damage, then "if that creature would die this turn, exile it instead" (K flag X)
  if(m=s.match(/^(.+? deals \S+ damage to [^.]+?|target creature gets -\d+\/-\d+ until end of turn)\. if (?:that creature(?: or planeswalker)?|a creature dealt damage this way|a permanent dealt damage this way|that permanent|it's a creature, it can't be regenerated this turn, and if it) would die this turn, exile it instead$/is)){const r=lcl(m[1],X);if(!r||r.length!==1||!/^K,[^,]*c/.test(r[0]))return null;const z=r[0].split(',');while(z.length<8)z.push('');if(z[7])return null;z[7]='X';return[z.join(',')]}
  if(m=s.match(/^(.+)\. if a creature( an opponent controls)? would die this turn, exile it instead$/is)){const r=lcl(m[1],X);return r?.length?['xdt'+(m[2]?',O':''),...r]:null}
  // "… to the battlefield. If it would leave the battlefield, exile it instead": J flag x, "would die" flag y
  if(m=s.match(/^(return (?:target )?.+? to the battlefield.*?)\. (?:if (?:it|that creature|that permanent|the creature) would leave the battlefield, exile it instead(?: of putting it anywhere else)?|(?:it|that creature) gains "if ~ would (leave the battlefield|die), exile it instead(?: of putting it anywhere else)?\.?")$/is)){
    const r=lcl(m[1],X);if(r?.length!==1||!/^J,/.test(r[0]))return null;
    const z=r[0].split(',');while(z.length<5)z.push('');if(z.length>5||/[CX]/.test(z[4]))return null;z[4]+=m[2]?.toLowerCase()==='die'?'y':'x';return[z.join(',')]}
  if((m=s.match(/^(until your next turn, up to one )?target (noncreature artifact|nontoken noncreature artifact)( you control)? becomes an artifact creature with (?:base )?power and toughness each equal to its mana value( until end of turn)?$/i))&&!m[1]!==!m[4])
    return[`tgp,Artifact.nonCreature${/nontoken/i.test(m[2])?'.nontoken':''},${m[3]?'Y':'A'},anim${m[1]?',yn':''}`];
  // "Add {R}{R}{R}. Spend this mana only to cast Dragon spells": the mana goes to the pool with its restriction (M,R#Dragon#s,3)
  if(/^add .+\. spend this mana only to /i.test(s)){const o=lonly('A'+s.slice(1),1);if(!o)return null;
    const r=lcl(o.add,X);if(!r?.length||r.some(x=>!/^M,[WUBRGC]+,/.test(x)))return null;
    const K=o.F==='-'?`#${o.AB==='*'?'':o.AB}#a`:o.AB?o.AB==='*'?`#${o.F}#*`:o.AB===o.F?'#'+o.F:null:`#${o.F}#s`;
    return K&&r.map(x=>x.replace(/^M,([WUBRGC]+)/,'M,$1'+K))}
  // "… Then that permanent's controller may sacrifice a land. If the player does, they may copy ~ and may choose a new target for that copy"
  if(m=s.match(/^(.+?)\. (?:then )?(?:that player|that player or that permanent's controller|that (?:permanent|creature)'s controller) may (?:(?:pay ((?:\{\w\})+)|(sacrifice a land)|(discard a card))\. if the player does, they may )?copy ~ and may choose a new target for that copy$/i)){
    const r=lcl(m[1],X),pay=m[2]?'pm@'+m[2].replace(/[{}]/g,''):m[3]?'E@l@1@Y':m[4]?'Q@1':'';if(!r?.length)return null;
    return[...r,pay?`epl,V,,m,${pay},cpy`:'epl,V,,m,cpy']}
  if(m=s.match(/^(.+?)\. if ~ was cast from a graveyard, you may copy ~ and may choose a new target for the copy$/i)){const r=lcl(m[1],X);return r?.length?[...r,'?>cfg:epl,Y,,m,cpy']:null}
  // "cast target instant card from a graveyard without paying its mana cost. If that spell would be put into a graveyard, exile it instead"
  if(m=s.match(/^cast (?:up to one )?target (.+?) card(?: with mana value (.+?))? from (your|an opponent's|a|that player's) graveyard(?: with mana value (.+?))? without paying its mana cost(\. if (?:that spell|a spell cast this way|an instant or sorcery spell cast this way) would be put into (?:a|your|their|its owner's) graveyard(?: this turn)?, exile it instead)?$/i)){
    const q=lnp(m[1].replace(/, or |, /g,' or ')+' card'),v=m[2]||m[4];if(!q||!q.flt||/[!:;,]/.test(q.flt)||q.flt==='caepl')return null;
    const Z={your:'Y',"an opponent's":'O',a:'A',"that player's":'X'}[m[3].toLowerCase()];let c='';
    if(v){let w;if(w=v.match(/^(\d+) or less$/))c='.lt'+(+w[1]+1);else if(/^X or less$/.test(v))c='.lt#x+1';else if(w=v.match(/^less than or equal to (.+)$/i)){const k=/^(?:~'s|its) power$/i.test(w[1])?'op':lcount(w[1]);if(!k||!/^\w+$/.test(k))return null;c=`.lt#${k}+1`}else return null}
    return[`fg,${Z},${q.flt.split('/').map(x=>x+c).join('/')},1${m[5]?'':',k'}`]}
  // "cast target instant or sorcery card from your graveyard this turn. If that spell would be put into your graveyard, exile it instead": as if it had flashback
  if(m=s.match(/^cast target (instant or sorcery|instant|sorcery) card from your graveyard this turn\. if that spell would be put into (?:a|your) graveyard(?: this turn)?, exile it instead$/i))return[`zg,${/or/i.test(m[1])&&/instant/i.test(m[1])?'Instant/Sorcery':m[1][0].toUpperCase()+m[1].slice(1).toLowerCase()},fb`];
  // threaten: gain control until end of turn, untap, haste
  if(m=s.match(/^gain control of target (creature|artifact or creature|creature or artifact)(?: an opponent controls| you don't control)? until end of turn\. untap (?:that creature|it|that permanent)\. (?:it|that creature|that permanent) gains haste until end of turn(?:\. (.+))?$/i)){const S0=`S,${/artifact/i.test(m[1])?'ca':'c'},e`;if(!m[2])return[S0];const r=lcl(m[2],X);return r&&[S0,...r]}
  // voting (will of the council, council's dilemma)
  if(m=s.match(/^(?:(?:will of the council|council's dilemma) — )?starting with you, each player votes for ([a-z][a-z' ]*?) or ([a-z][a-z' ]*?)\. (.+)$/is)){const r=lvote(m[1].toLowerCase(),m[2].toLowerCase(),m[3]);return r&&[r]}
  // Eldrazi Spawn (0/1) and Scion (1/1) tokens with "Sacrifice this: Add {C}"
  if(m=s.match(/^create (a|an|one|two|three|four|five|x) (0\/1|1\/1) colorless eldrazi (spawn|scion) creature tokens?(?: with "sacrifice (?:~|this (?:token|creature)): add \{c\}\.")?(?:\. (?:it has|they have) "sacrifice (?:~|this (?:token|creature)): add \{c\}\.")?"?(?:\.? (.+))?$/i)){if((m[2]==='0/1')!==(m[3].toLowerCase()==='spawn'))return null;const n=ln(m[1]);if(!n)return null;const O=`O,${n},${m[3].toLowerCase()==='spawn'?9:16},Y`;if(!m[4])return[O];const r=lcl(m[4],X);return r&&[O,...r]}
  // "Add an amount of {G} equal to …" (Marwyn, Karametra's Acolyte)
  if(m=s.match(/^add an amount of \{([wubrgc])\} equal to (.+)$/i)){const k=lcount(m[2]);return k?[`M,${m[1].toUpperCase()},${k}`]:null}
  // bite: one creature deals damage equal to its power to another
  if(/^target creature you control deals damage equal to its power to another target creature$/i.test(s))return['F,C,,1,,A'];
  /* cdm (request 210): that creature hits everything else */if(m=s.match(/^(?:choose (target [^.]*?creature you control)\. it|(target [^.]*?creature you control)) deals damage equal to its power to each other creature( and each opponent)?$/i)){const q=lnp(m[1]||m[2]);return q&&!q.other&&q.who==='Y'&&!/[!:;#,]/.test(q.flt)?[`cdm,${q.flt==='Creature'?'':q.flt},${m[3]?',O':''}`]:null}
  if(/^target creature you control deals damage equal to its power to (?:target|up to one target) creature(?: or planeswalker)?(?: you don't control| an opponent controls)$/i.test(s))return[/or planeswalker/i.test(s)?'F,C,,1,,,,P':'F,C,,1'];
  // amount suffix
  if(m=s.match(/^search your library for up to X basic land cards, where X is the number of (.+?)[,.] put (?:them|those cards) onto the battlefield tapped(?:, then shuffle)?$/i)){const c=lcount(m[1]);return c?[`R,${c},b,Basic`]:null}
  let cnt=null;if(m=s.match(/^(.*?),? (?:where x is|for each) (.+)$/i)){cnt=lcount(m[2]);if(!cnt)return null;s=m[1];LCL_CNT=1}
  else if(m=s.match(/^(.*?) (?:cards |life |damage )?equal to (.+?)( to [^.]+)?$/i)){cnt=lcount(m[2]);if(!cnt)return null;const h=m[1],w=m[3]||'',ct=m[2];
    if(m=h.match(/^(?:you )?(gain|lose|draw|mill)$/i))return[({gain:'H,',lose:'L,',draw:'D,',mill:'I,'})[m[1].toLowerCase()]+cnt+(/gain/i.test(m[1])?'':',Y')];
    if(m=h.match(/^(each opponent|target (?:player|opponent)|each player|that player|its controller) (loses|mills|gains|draws)$/i)){const a=lwho(m[1]);return a&&m[2]!=='gains'?[({loses:'L,',mills:'I,',draws:'D,'})[m[2].toLowerCase()]+cnt+','+a]:null}
    /* "~ deals damage equal to its power": its = ~, not a target; the engine knows its last power when it is gone */if(/^(~|this creature) deals$/i.test(h)&&(m=ct.trim().match(/^its (power|toughness)$/i)))cnt=m[1].toLowerCase()==='power'?'op':'oq';
    if(/^(~|it|that creature|this creature) deals$/i.test(h)&&w)return ldmg(cnt,w.slice(4));return null}
  const N=v=>{const k=ln(v);if(k==null)return null;if(!cnt)return k;LCL_CNT=0;return k==='1'||k==='x'?cnt:cnt+'*'+k};
  /* a second amount: X takes the count too ("draw X cards and lose X life, where X is …"), a number stays */const NX=v=>{const k=ln(v);return k==='x'&&cnt?(LCL_CNT=0,cnt):k};
  const R=re=>m=s.match(new RegExp('^(?:'+re.replace(/#/g,LNR)+')$','i'));
  // earthbend, incubate, manifest, cloak (requests 295, 297 and 298)
  // the second one is marked, so that it isn't taken for the same instruction written twice
  if(m=s.match(/^earthbend (\d|one|two|three|four|five), then earthbend (\d|one|two|three|four|five)$/i))return[`bcr,T,0/0,H,,,pk,Land,Y,,${ln(m[1])}`,`bcr,T,0/0,H,,,pk2,Land,Y,,${ln(m[2])}`];
  if(R('(?:you )?earthbend #')){n=N(m[1]);return n&&!/[,;:]/.test(n)?[`bcr,T,0/0,H,,,pk,Land,Y,,${n}`]:null}
  if(R('untap that land'))return['us,Z'];
  // copies of abilities (request 302)
  if(R('copy that activated ability'))return['cab'];
  if(R("copy target (activated or )?triggered ability you control(?: from an? ([a-z]+) source)?( X times| twice)?")){const q=m[2]?/^colorless$/i.test(m[2])?{flt:'colorless'}:lnp(m[2]):null;if(m[2]&&!q?.flt)return null;return[`cab,T,${q?.flt||''},${m[3]?/X/.test(m[3])?'x':2:''},${m[1]?'':'t'}`.replace(/,+$/,'')]}
  if(R('(?:(you|its controller|they) )?incubates? (?:#|(3 X times))( twice)?')){
    if(m[3])return null;const w=/^its/i.test(m[1]||'')?'Z':'Y';if(/^they/i.test(m[1]||''))return null;n=N(m[2]);
    return n&&!/[,;:]/.test(n)?[`inc,${n}${w==='Z'||m[4]?','+w:''}${m[4]?',2':''}`]:null}
  if(R('transform (target|an|all) incubator tokens? you control'))return['itr,'+({target:'T',an:'1',all:'A'})[m[1].toLowerCase()]];
  if(m=s.match(/^(manifest dread|(?:manifest|cloak) .+?)(?:, then|,? and) (attach ~ to|put (a|an|one|two|three|four|five|x) \+1\/\+1 counters? on) (?:it|that creature)$/i)){
    const r=lcl0(m[1],X);return r?.length===1&&/^mn[fd]/.test(r[0])&&!/^mnf,(?!1,)/.test(r[0])?[...r,/^attach/i.test(m[2])?'atl':`P,${ln(m[3])},N`]:null}
  if(R('(?:(you|its controller|that player) )?manifests? dread( twice)?')){const w=/^its/i.test(m[1]||'')?',Z':/^that/i.test(m[1]||'')?',X':'';return['mnd'+(m[2]&&!w?',Y':w)+(m[2]?',2':'')]}
  if(R("(?:you )?(manifest|cloak) the top (?:card|# cards) of (your|that player's) library")){n=m[2]?N(m[2]):'1';const c=/^c/i.test(m[1]);return n&&[`mnf,${n},Y${/^that/i.test(m[3])?',o':c?',':''}${c?',c':''}`]}
  if(R('(manifest|cloak) a card from your hand'))return[`mnf,1,Y,h${/^c/i.test(m[1])?',c':''}`];
  if(R('turn target face-down creature( you control| an opponent controls)? face up'))return[`tup,T${m[1]?/you/.test(m[1])?',mine':',opp':''}`];
  if(R("~ deals # damage to ([^.]+)")||R('it deals # damage to ([^.]+)')||R('this creature deals # damage to ([^.]+)'))return(n=N(m[1]))&&ldmg(n,m[2]);
  if(R('prevent all damage that would be dealt to (target creature|~) this turn'))return[`pvn,${m[1]==='~'?'S':'c'},*`];if(R('prevent all combat damage that would be dealt to players this turn'))return['pva,Pc'];if(R('prevent all (?:combat )?damage that would be dealt to you this turn by attacking creatures|prevent all combat damage that would be dealt to you this turn'))return['pva,yP'];if(R('prevent the next # damage that would be dealt to (any target|target creature or player|target creature|target player|you|~) this turn')){n=N(m[1]);const w=m[2].toLowerCase();return n&&[`pvn,${/any|or player/.test(w)?'cpf':w==='target creature'?'c':w==='target player'?'f':w==='you'?'Y':'S'},${n}`]}
  if(/^your opponents can't cast spells this turn$/i.test(s))return['ncO'];if(/^your opponents can't cast noncreature spells this turn$/i.test(s))return['ncO,nonCreature'];if(/^target player can't cast spells this turn$/i.test(s))return['ncO,T'];
  if(R("(?:you )?draw # cards? at the beginning of the next turn's upkeep"))return(n=N(m[1]))&&[`nu,D,${n},Y`];
  if(R('draw # (?:additional )?cards?')||R('you draw # cards?'))return(n=N(m[1]))&&[`D,${n},Y`];
  if(R('draw # cards?,? (?:and|then) discard # cards?'))return[`D,${N(m[1])},Y`,`Q,${NX(m[2])},Y`];
  if(R('discard # cards?,? then draw # cards?'))return[`Q,${ln(m[1])},Y`,`D,${N(m[2])},Y`];
  if(R('draw # cards? and (?:you )?lose # life'))return[`D,${N(m[1])},Y`,`L,${NX(m[2])},Y`];
  if(R('(.+?) (draws|discards|loses|mills|gains) # (?:cards?|life)(?: and (you) gain # life)?')){const w=lwho(m[1]);n=N(m[3]);if(!w||!n)return null;const a=({draws:'D',discards:'Q',loses:'L',mills:'I',gains:'H'})[m[2].toLowerCase()];if(!a||a==='H'&&(w==='Y'||/opponent/i.test(m[1])&&w==='T'))return null;return[`${a},${n},${w}`,...(m[4]?[`H,${N(m[5])}`]:[])]}
  if(R('(.+?) (?:discards|discard) (?:their|your|his or her) hands?')){const w=lwho(m[1]);return w&&[`Q,9,${w}`]}if(R('discard your hand'))return['Q,9,Y'];
  if(R('discard # cards?'))return[`Q,${N(m[1])},Y`];
  if(R('(?:you )?gain # life')||R('you gain # life'))return(n=N(m[1]))&&['H,'+n];
  if(R('(?:you )?gain # life and draw # cards?'))return['H,'+N(m[1]),`D,${N(m[2])},Y`];
  if(R('you draw # cards? and you lose # life')||R('you draw # cards? and lose # life'))return[`D,${N(m[1])},Y`,`L,${NX(m[2])},Y`];
  if(R('(?:you )?lose # life'))return(n=N(m[1]))&&[`L,${n},Y`];
  if(R('(?:you )?mill # cards?')||R('put the top # cards? of your library into your graveyard')||R('(?:you )?mill a card'))return[`I,${N(m[1]||'1')},Y`];
  if(R('surveil (\\d+|x)'))return['v,'+N(m[1])];if(R('scry (\\d+|x)'))return['w,'+N(m[1])];if(R('look at the top (two|three|four|five|six|seven|\\d+|x) cards of your library, then put them back in any order'))return['w,'+N(m[1])+',o'];
  if(R('exile the top (?:card|# cards) of your library')&&X.imp)return[`im,${m[1]?N(m[1]):1}`+(X.imf||X.imn?`,${X.imf||''}${X.imn?',n':''}`:'')];
  if(m=s.match(/^you and that player each (draw|gain|lose|mill|discard) (.+)$/i)){const V={draw:'draws',gain:'gains',lose:'loses',mill:'mills',discard:'discards'}[m[1].toLowerCase()],x=lcl0('you '+m[1]+' '+m[2],{})||lcl0(m[1]+' '+m[2],{}),y=lcl0('that player '+V+' '+m[2],{});return x&&y&&x.length===1&&y.length===1?[...x,...y]:null}
  if(/^put ~ on top of your library from your graveyard$/i.test(s))return['bre,t'];
  if(R('investigate(?: (twice))?'))return[`O,${m[1]?2:1},${tokSpec('Clue')},Y`];if(R('populate'))return['cp,T,Creature.token,,,,'];if(R('proliferate'))return['pr'];
  if(R('(?:~|it|this creature) (?:explores|connives)')||R('(?:it|that creature|~) connives'))return/expl/i.test(s)?['ep']:['cn,1'];
  // can't be blocked / can't block this turn: keyword 0 or j until end of turn
  if(R("up to (two|three|four|five) target creatures can't block this turn"))return[`nbl,${{two:2,three:3,four:4,five:5}[m[1]]}`];
  if(R("(target creature|~) doesn't untap during its controller's next untap step"))return[m[1]==='~'?'fz,m':'fz,n'];
  if(R("switch (~|target creature)'s power and toughness until end of turn"))return[`swp,${m[1]==='~'?'S':'T'}`];
  if(R("target (instant or sorcery|sorcery|instant) card in your graveyard gains flashback until end of turn"))return[`zg,${m[1]==='instant or sorcery'?'Instant/Sorcery':m[1][0].toUpperCase()+m[1].slice(1)},fb`];if(R("each instant and sorcery card in your graveyard gains flashback until end of turn"))return['fba,Instant/Sorcery'];
  if(R("all creatures able to block (target creature|~|it) this turn do so"))return[m[1]==='target creature'?'p,0,0,Y':m[1]==='~'?'b,0,0,Y':null].filter(Boolean);if(R("(target creature|~) must be blocked this turn if able"))return[m[1]==='~'?'b,0,0,k':'p,0,0,k'];
  if(R("(?:enchanted|equipped) creature gains (.+?) until end of turn")){let k='';for(const w of m[1].toLowerCase().split(/,? and |, /)){if(!LK[w]||w==='flash'||w==='shroud')return null;k+=LK[w]}return[`b,0,0,${k},X`]}
  if(R("put an? (\\+1/\\+1|\\w+) counter on ~ and untap it"))return[`P,1,S${m[1]==='+1/+1'?'':','+m[1]}`,'us'];
  if(R("(.+?) gains? protection from (the color of your choice|white|blue|black|red|green) until end of turn")){const w=m[1].toLowerCase(),c=m[2]==='the color of your choice'?'*':m[2][0].toUpperCase()+m[2].slice(1);if(/^(~|this creature)$/.test(w))return[`pc,${c},S`];if(w==='target creature you control')return[`pc,${c}`];return null}
  if(R("(?:up to one )?target creature( an opponent controls)? can't attack or block this turn"))return['nbl,1,a'+(m[1]?',O':'')];
  /* request 283: loyalty counters on this planeswalker, extra turns */if((m=s.match(/^put (a|one|two|three|four|five) loyalty counters? on ~(?: for each (.+))?$/i))&&!(m[2]&&/^(?:two|three|four|five)$/i.test(m[1]))){const c=m[2]?lcount('the number of '+m[2].replace(/^(creature|artifact|land|planeswalker|enchantment)\b/,'$1s')):({two:2,three:3,four:4,five:5}[m[1].toLowerCase()]||1);if(c&&!/[,;:/]/.test(c))return['ct,loy,'+c+',S']}
  if(/^you take an extra turn after this one$/i.test(s))return['Z'];
  if(R("target creature can't attack this turn"))return['nbl,1,t'];if(R('you win the game'))return['wgm'];if(R("(creatures without flying|creatures your opponents control|monocolored creatures|creatures with power (?:\\w+) or less) can't block this turn")){q=lnp(m[1]);if(q&&q.ts==='c'&&q.who!=='Y'&&!q.other){const F=q.flt==='Creature'?'':q.flt;return[`nbA,${q.who==='O'?'O':'A'},${F}`]}}if(R('you lose the game'))return['lgm'];if(R("put ~ on top of its owner's library"))return['tlb'];if(R("return (?:it|that card) to the battlefield (tapped )?under (its owner's|your) control( tapped)?(?: with an? (\\+1/\\+1|flying|finality) counter on it)?")){const K=m[4]?{'+1/+1':'p1',flying:'F',finality:'finality'}[m[4]]:'';return[`rbi,${m[1]||m[3]?'t':''},${K},${m[2]==='your'?'y':'o'}`]}if(R("exile ~\\. return (?:it|~) to the battlefield under (?:its owner's|your) control at the beginning of the next end step"))return['xse,S'];if(R("exile target creature you control\\. return (?:it|that card) to the battlefield under (?:its owner's|your) control at the beginning of the next end step"))return['xse,T'];if(R("put its counters on target creature you control"))return['zfk,T'];if(R("target creature attacks this turn if able"))return['p,0,0,A'];if(R("sacrifice (?:it|~) at end of combat"))return['eoc,q'];if(R("destroy (?:it|~) at end of combat"))return['eoc,d'];if(R("return (?:it|~) to its owner's hand at end of combat"))return['eoc,h'];if(R("remove a \\+1/\\+1 counter from (?:it|~) at end of combat"))return['eoc,r'];if(R("untap (?:it|~) and remove it from combat"))return['rfc,S'];if(R("target creature can't be regenerated this turn"))return['nrt'];if(R("sacrifice (?:~|it) unless you return (an?|another) ([a-z ]+?) you control to (?:its|their) owner's hand")){q=lnp(m[2]+' you control');if(q&&q.who==='Y'&&!q.other&&!/[!:;,/]/.test(q.flt)&&!/untapped|tapped/.test(q.flt))return[`k,1,${q.flt},!${m[1]==='another'?',o':''}`]}if(R("sacrifice (?:~|it) unless you (tap|exile) (an untapped|an?) ([a-z ]+?) you control(?: other than ~)?")){q=lnp(m[3]+' you control');if(q&&q.who==='Y'&&!q.other&&!/[!:;,]/.test(q.flt))return[`sux,${(q.flt||'Permanent').split('/').map(x=>m[1]==='tap'?x+'.untapped':x).join('/')},,${m[1]==='tap'?'p':'x'}`];return null}if(R("(sacrifice|tap) (?:~|it) unless you sacrifice (?:a|an|another) (.+?)")){q=lnp(m[2]);if(q&&q.who==='A'&&!/[!:;,]/.test(q.flt))return[`sux,${q.flt||'Permanent'},${m[1]==='tap'?'t':''}`];return null}if(R("return ~ from your graveyard to the battlefield( tapped)?( with a finality counter on it)?"))return['bre,0,'+(m[1]?'t':'')+(m[2]?',f':'')];if(R("(~|target creature) has base power and toughness (\\d+)/(\\d+) until end of turn"))return[`bpt,${m[2]},${m[3]},${m[1]==='~'?'S':'T'}`];if(R("untap up to (two|three|four|five|six|seven|\\d+) lands")){const k=ln(m[1]);return k?['utl,'+k]:null}if(R("prevent all (combat )?damage that would be dealt by target creature this turn"))return['nby,'+(m[1]?'c':'a')];{const u=s.match(/^until end of turn, ((?:~|target [a-z ]+?) becomes an? .+?)(\. It's still an? \w+)?$/i);if(u)s=u[1]+' until end of turn'+(u[2]||'')}if(R("(~|target [a-z ]+?) becomes an? (\\d+)\\/(\\d+) ((?:(?:white|blue|black|red|green|colorless)(?:,? and |, | ))*)((?:(?!artifact |creature )[A-Z][a-z'-]+ )*)(artifact )?creature(?: with ([a-z ,]+?))? until end of turn(?:\\. It's still an? (?:land|artifact|enchantment))?")){const all=/^all creature types$/i.test(m[7]||'');const K=m[7]&&!all?m[7].split(/,? and |, /).map(x=>LK[x.trim()]):[];if(all&&m[5].trim())return null;if(K.some(x=>!x))return null;const T=[...(m[6]?['Artifact']:[]),...m[5].trim().split(' ').filter(Boolean)];if(T.some(x=>!/^[A-Z][A-Za-z'-]+$/.test(x)))return null;const C=m[4].trim()?m[4].toLowerCase().split(/,? and |, | /).filter(Boolean).map(x=>({white:'W',blue:'U',black:'B',red:'R',green:'G',colorless:'C'})[x]).join(''):'';const PT=`${m[2]}/${m[3]}`,TY=all?'*':T.join(' ');if(m[1]==='~')return[`an,${PT},${K.join('')},${TY}${C?','+C:''}`];const q=lnp(m[1].replace(/^target /,''));if(!q||q.other||q.ts==='c'||!/^(l|a)$/.test(q.ts)||q.who==='O')return null;return[`ana,T,${q.flt},${PT},${K.join('')},${TY},${C},${q.who==='Y'?'':'a'}`]}if(R("shuffle ~ into its owner's library"))return['shs'];if(R("~ can block an additional creature this turn"))return['mbt,1'];if(R("~ loses defender until end of turn"))return['lkw,d,S'];if(R("~ gets ([+-]\\d+)/([+-]\\d+) until end of turn and can't be blocked this turn"))return[`b,${m[1].replace('+','')},${m[2].replace('+','')},0`];
  if(R("target creature can't block ~ this turn"))return['nbs'];
  if(R("target creature blocks ~ this turn if able"))return['mbk'];
  if(R("((?:up to one )?(?:other )?target creature(?: an opponent controls| defending player controls)?) gets ([+-]\\d+/[+-]\\d+) and loses ([a-z ,]+?) until end of turn")){
    const x=lcl(m[1]+' gets '+m[2]+' until end of turn',X),y=lcl('target creature loses '+m[3]+' until end of turn',X);
    return x?.length===1&&y&&/^p,/.test(x[0])?[...x,y[0]+',Z']:null}
  if(R("target creature loses ([a-z ,]+?) until end of turn")){let k='';for(const w of m[1].split(/,? and |, /)){const x=LK[w];if(!x||!'FRTDL12IXMVH'.includes(x)||w==='shroud')return null;k+=x}return k?['lkw,'+k]:null}
  if(R("(.+?) can't (be blocked|block) this turn")){const k=m[2]==='block'?'j':'0',w=m[1].toLowerCase();if(/^(~|this creature)$/.test(w))return[`b,0,0,${k}`];q=lnp(w);if(!q||!/^c$/.test(q.ts))return null;/* the target filter goes in a[4] with "you control" (mine), like other pumps */if(/^target /.test(w)&&q.flt==='Creature')return k==='0'?['p,0,0,0'+pF(q)]:q.who!=='Y'?['nbl,1']:null;if(/^target /.test(w)&&k==='0'&&q.who!=='O'&&!/[!:;,]/.test(q.flt))return['p,0,0,0'+pF(q)];if(/^creatures you control$/.test(w)&&k==='0')return['B,0,0,0'];return null}
  // "Target opponent reveals their hand. You choose a … card from it. That player discards that card." → Q,1,T,c,FILTER
  // the same, but the chosen card is exiled (Castigate, Tidehollow Sculler) → Q,1,T,c,FILTER,x
  if(m=s.match(/^target (?:opponent|player) reveals their hand(?:\.| and) you choose (a|an) (nonland card|card|nonland, noncreature card|noncreature, nonland card|creature card) from it(?: and exile that card|\. exile that card)(?:\. (.+))?$/i)){const w=m[2].replace(/^(non\w+), (non\w+)/,'$1 $2');const F=/^card$/i.test(w)?'':lnp(w)?.flt;if(F==null)return null;const D=`Q,1,T,c,${F==='caepl'?'':F},x`;if(!m[3])return[D];const r=lcl(m[3],X);return r&&[D,...r]}
  if(m=s.match(/^(?:target (?:opponent|player) reveals their hand|look at target (?:opponent|player)'s hand)(?:\.| and) you choose (a|an|two) (.+?) from it( with mana value \d+ or (?:less|greater))?\. (?:that player|they) discards? (?:that card|those cards)(?:\. (.+))?$/i)){const n=ln(m[1]);let w=m[2].trim()+(m[3]?m[3]:''),D;m[3]=m[4];if(/^cards?$/.test(w))D=`Q,${n},T,c,`;else{w=w.replace(/^(non\w+), (non\w+)/,'$1 $2');q=lnp(w);if(!q||/[!:;,]/.test(q.flt))return null;let F=q.flt==='caepl'?'':q.flt;if(/\bpermanent\b/i.test(w)&&!/\bperm\b/.test(F)){if(F.includes('/'))return null;F=F?F+'.perm':'perm'}/* a nonland permanent card is no instant */D=`Q,${n},T,c,${F}`}if(!m[3])return[D];const r=lcl(m[3],X);return r&&[D,...r]}
  // regeneration and goad
  if(R('regenerate (?:~|this \\w+)'))return['rg'];if(R('regenerate (?:it|that creature)'))return['rg,Z'];if(R('regenerate (?:enchanted|equipped) creature'))return['rg,X'];
  if(R('regenerate (another )?(target .+)')){q=lnp(m[2]);return q&&!/[a-z]{3,}\d|#/.test(q.flt)?[`rg,T,${q.flt==='Creature'?'':q.flt}${m[1]?',o':''}`]:null}
  if(R('regenerate (?:each|all) (.+? you control)')){q=lnp(m[1]);return q&&q.who==='Y'?[`rg,A,${q.flt==='Creature'?'':q.flt}`]:null}
  if(R('goad (?:it|that creature)'))return['gd,Z'];
  if(R('goad (target .+)')){q=lnp(m[1]);return q&&/^(Creature|[A-Z][a-z]+(\.[A-Za-z]+)*)$/.test(q.flt)&&q.who!=='Y'?[`gd,T,${q.flt==='Creature'?'':q.flt}`]:null}
  if(R("goad (?:each|all) creatures? (?:your opponents control|you don't control)"))return['gd,O'];
  if(R('destroy that creature at end of combat'))return['sj,d,e'];if(m=s.match(/^tap all (other )?(.+?)( your opponents control)?$/i)){q=lnp(m[2]);if(q&&!/[!:;,]/.test(q.flt)&&q.who==='A'&&!/target|chosen/.test(m[2]))return[`tpo,${q.flt},${m[3]?'':'A'},${m[1]?'o':''}`]}if(R("return that creature to its owner's hand at end of combat"))return['sj,h,e'];if(R("that creature doesn't untap during its controller's next untap step"))return['sj,f'];if(R("~ doesn't untap during (?:its controller's|your) next untap step"))return['fz,m'];if(R("sacrifice (?:it|~) unless you return (an untapped|a|an) (Plains|Island|Swamp|Mountain|Forest|non-Lair land|land) you control to its owner's hand")){const T=m[2]==='non-Lair land'?'Land.nonLair':m[2]==='land'?'Land':m[2];return[`k,1,${T}${/untapped/.test(m[1])?'.untapped':''},!`]}if(R('sacrifice (?:it|~) unless you pay ((?:\\{[0-9WUBRGC]\\})+)'))return[`su,${lcost(m[1])}`];if(R("tap that creature(?:\\. it| and it) doesn't untap during its controller's next untap step"))return['sj,z'];if(R('destroy that creature'))return['sj,d'];
  if(R('you become the monarch'))return['m'];if(R('target player takes (an|two) extra turns? after this one'))return['Z,T'+(m[1]==='an'?'':','+ln(m[1]))];if(R('take an extra turn after this one'))return['Z'];if(R('prevent all damage that would be dealt (?:this turn to (creatures(?: you control)?)|to (creatures(?: you control)?|you and creatures you control) this turn)'))return['pva,'+({creatures:'c','creatures you control':'cy','you and creatures you control':'ycy'})[(m[1]||m[2]).toLowerCase()]];if(R('prevent all combat damage that would be dealt this turn'))return['V'];
  if(R('discover (\\d+|x)'))return['dc,'+N(m[1])];
  /* amass grows the Army you already control; the engine can only make a new token, so amass doesn't read (card-learning request) */
  // destroy, exile, return
  if(R('(destroy|exile) (?:up to (one|two|three|x) )?(?:other |another )?(target .+)')){const upN=m[2]?N(m[2].toLowerCase()):1;if(upN==null)return null;m[2]=m[3];if(/graveyard/.test(L)){if(/^exile target (?:player|opponent)'s graveyard$/.test(L))return['G,P'];return null}
    if(/you control, then return/.test(L)){q=lnp(m[2].replace(/, then return.*/,''));if(!q||/[!:;,@#]/.test(q.flt))return null;const F=[q.flt,/^\w+ (?:up to one )?(?:other|another) /i.test(s)?'oth':''].filter(Boolean).join('.');return[flickOne(F,s)]}
    let un='';if(/ until (?:~|this (?:creature|enchantment|artifact|permanent)) leaves the battlefield$/i.test(L)){if(/^des/i.test(m[1]))return null;m[2]=m[2].replace(/ until (?:~|this \w+) leaves the battlefield$/i,'');un=',,U'}
    q=lnp(m[2]);if(q?.who==='O')un=un?',O,U':',O';if(q?.who==='Y'){if(un||q.other||/(other|another) target|^you may/.test(L))return null;un=',Y'}return q?[`K,${q.ts},${/des/i.test(m[1])?'d':'x'},${upN},,${/^(Creature|Artifact|Enchantment|Planeswalker|Land|\/)*$/.test(q.flt)?'':q.flt}${un}`]:null}
  if(R("return the exiled (?:card|cards|permanent|creature) to (the battlefield under (?:its|their) owners?'s? control|(?:its|their) owners?'s? hands?)"))return[/hand/i.test(m[1])?'rx,h':'rx'];
  if(R('(destroy|exile) (?:all|each) (.+)')){if(/^exile all (?:cards from all )?graveyards$/.test(L))return['G,A'];if(/graveyard/.test(L))return null;q=lnp(m[2]);return q&&q.who!=='Y'&&!q.other?[`W,${q.ts},${/des/i.test(m[1])?'d':'x'},${q.who==='O'?'O':'A'},${/^(Creature|Artifact|Enchantment|Planeswalker|Land|\/)*$/.test(q.flt)?'':q.flt}`]:null}
  if(R("return (?:up to one )?(?:other )?(target .+?) to (?:its|their) owner's hand")&&!/graveyard/.test(L)){q=lnp(m[1]);return q&&(q.who==='Y'?[`k,1,${q.flt||'Permanent'}`]:[`K,${q.ts},h,1,,${/^(Creature|Artifact|Enchantment|Planeswalker|\/)*$/.test(q.flt)?'':q.flt}${q.who==='O'?',O':''}`])}
  if(R("return (?:all|each) (.+?) to (?:its|their) owners?'s? hands?")&&!/graveyard/.test(L)){q=lnp(m[1]);return q&&!q.other?[`W,${q.ts},h,${q.who==='O'?'O':'A'},${/^(Creature|Artifact|Enchantment|Planeswalker|\/)*$/.test(q.flt)?'':q.flt}`]:null}
  if(R("return (a|another) (.+? you control) to (?:its|their) owner's hand")){q=lnp(m[2]);return q&&[`k,1,${q.flt||'Permanent'}${/^an/i.test(m[1])?',,o':''}`]}/* k without a filter means a land */
  if(R('(?:put|shuffle) (target .+?) (on (?:the )?top of|on (?:the )?bottom of|into) (?:its|their) owner\'s library')){q=lnp(m[1]);return q&&!(q.who==='Y'&&q.other)?[`K,${q.ts},${/top/.test(m[2])?'t':'s'},1,,${q.flt}${q.who==='O'?',O':q.who==='Y'?',Y':''}`]:null}
  if(R('sacrifice (?:~|it|this \\w+)'))return['ss'];if(R('exile ~'))return['xs'];if(R('(you|each opponent|each player) blights? (\\d+)')||R('()blight (\\d+)'))return[`blt,${m[2]},${{'each opponent':'O','target opponent':'To','each player':'A'}[(m[1]||'').toLowerCase()]||'Y'}`];
  /* "(you may) have target creature get +N/+N until end of turn" says "target creature gets ..." (the "you may" is read before) */if(m=s.match(/^have (target creature|~) get ([+-]\d+\/[+-]\d+ until end of turn)$/i)){const r=lcl0(m[1]+' gets '+m[2],X);if(r)return r}
  /* "exile ~, then return it to the battlefield transformed under your control" (saga chapters): xtf */if(/^exile ~, then return it to the battlefield transformed under (?:your|its owner's) control$/i.test(s))return['xtf'];
  /* "Counter target spell. If that spell is countered this way, exile it / put it on top of / on the bottom of / into its owner's library or hand instead": destination a[3] (Card-learning-engine.md, request 19) */
  {const D=s.match(/^(.+?)\. if that spell is countered this way, (exile it instead of putting it into its owner's graveyard|put it on top of its owner's library instead of into that player's graveyard|put it on the bottom of its owner's library instead of into that player's graveyard|put it into its owner's hand instead of into that player's graveyard)$/i);if(D){const c=lcl0(D[1],X);const z=/^exile/i.test(D[2])?'ex':/on top/i.test(D[2])?'top':/bottom/i.test(D[2])?'lib':'hand';if(c&&c.length===1&&/^C,[Acni],/.test(c[0])){const q=c[0].split(',');while(q.length<5)q.push('');q[4]=z;return[q.join(',')]}return null}}
  if(R('counter target (.+?)(?: unless its controller pays \\{(\\d+|x)\\})?')){let w=m[1].toLowerCase(),fl='';const v=w.match(/^(.*?spell) with mana value (\d+)( or (less|greater))?$/);if(v){w=v[1];fl=v[4]==='less'?'lt'+(+v[2]+1):v[4]==='greater'?'mv'+v[2]:'eq'+v[2]}const k={spell:'A','creature spell':'c','noncreature spell':'n','instant or sorcery spell':'i','activated or triggered ability':0}[w];if(k)return[`C,${k},${m[2]?.toLowerCase()||''}`+(fl?','+fl:'')];/* other spell types and colors go in the filter (request 39): "instant spell" C,A,,Instant; "enchantment, instant, or sorcery spell" Enchantment/Instant/Sorcery; "blue instant spell" Blue.Instant */if(k===undefined&&/ spell$/.test(w)){const TW={instant:'Instant',sorcery:'Sorcery',artifact:'Artifact',enchantment:'Enchantment',creature:'Creature',planeswalker:'Planeswalker',battle:'Battle',legendary:'Legendary',white:'White',blue:'Blue',black:'Black',red:'Red',green:'Green',multicolored:'multi',monocolored:'mono',colorless:'Colorless',noncreature:'nonCreature',nonartifact:'nonArtifact',nonblack:'nonBlack',nonred:'nonRed',nonwhite:'nonWhite',nonblue:'nonBlue',nongreen:'nonGreen'};const alts=w.replace(/ spell$/,'').split(/,? or |, /);const F=[];/* "red instant or sorcery spell": the color in front belongs to every type */const AJ=/^(white|blue|black|red|green|multicolored|monocolored|colorless|legendary)$/;const w0=alts[0].trim().split(' '),pre=w0.length>1&&AJ.test(w0[0])&&alts.slice(1).every(x=>!x.trim().split(' ').some(y=>AJ.test(y)))?TW[w0[0]]+'.':'';for(const x of alts){const ws=x.trim().split(' ');if(!ws.every(y=>TW[y]))return null;const t=ws.map(y=>TW[y]).join('.');F.push(pre&&!t.startsWith(pre)?pre+t:t)}return[`C,A,${m[2]?.toLowerCase()||''},`+F.map(x=>fl?x+'.'+fl:x).join('/')]}return null}
  if(R('gain control of (target .+?)( until end of turn| for as long as .+)?')){q=lnp(m[1]);if(!q||q.other||/until end/.test(L))return null;const d=m[2]||'',md=!d?'':/^ for as long as you control (?:~|this \w+)$/.test(d)?'c':/^ for as long as ~ remains on the battlefield$/.test(d)?'b':null;if(md==null)return null;const F=q.flt.split('/').every(x=>/^(Creature|Artifact|Land|Enchantment|Planeswalker|Permanent|Battle)$/.test(x))?'':q.flt;return['S,'+q.ts+(md||F?','+md:'')+(F?','+F:'')]}
  // stats and counters
  const G1='([+−-](?:\\d+|x))\\/([+−-](?:\\d+|x))';
  if(R(`(.+?) (?:gets?|get) ${G1}(?: and (?:gains?|have|has) (.+?))?(?: until end of turn)?`)){if(!/until end of turn/i.test(s))return null;const[a,b]=P2(m[2],m[3]),k=m[4]?lkw(m[4]):'';if(k==null)return null;const w=m[1].toLowerCase(),c=x=>cnt&&/^-?(1|x)$/.test(x)&&!(LCL_CNT=0)?(x[0]==='-'?'-':'')+cnt:x;
    if(/^(~|it|this creature|that creature)$/.test(w))return[`b,${c(a)},${c(b)},${k}${w==='it'?',I':w==='that creature'?',C':''}`];
    if(/^(?:enchanted|equipped) creature$/.test(w))return a[0]==='-'||b[0]==='-'?null:[`b,${c(a)},${c(b)},${k},X`];
    q=lnp(w)||lnp(m[1]);if(!q)return null;const all=(/^(all|each|other|creatures|\w+s you control)/.test(w)||/\bcreatures\b/.test(w))&&!/target/.test(w);
    if(/target/.test(w)&&a[0]==='-'&&/^[-+]?0$/.test(b)&&!/[!:;,/]/.test(q.flt))return[`p,${c(a)},0,${k},,${q.flt}${q.who==='O'?'.opp':q.who==='Y'?'.mine':''}`]; // "-2/-0" on a target
    if(/target/.test(w)&&/^-0$/.test(a)&&/^-\d+$/.test(b)&&!all&&pF(q)!=null)return[`p,0,${b},${k}${pF(q)}`]; // "-0/-3" on a target
    if(/target/.test(w)&&/^-[1-9]\d*$/.test(a)&&/^-[1-9]\d*$/.test(b)&&a!==b&&!all&&!/\//.test(q.flt)&&pF(q)!=null)return[`p,${a},${b},${k}${pF(q)}`]; // "-3/-1" on a target
    if((b[0]==='-')!==(a[0]==='-')&&/target/.test(w)&&!all&&!/x/i.test(a+b)&&!/[!:;,/]/.test(q.flt)&&q.who!=='O'&&!/^-0$/.test(b)&&!/^[-+]?0$/.test(a))return pF(q)==null?null:[`p,${c(a)},${c(b)},${k}${pF(q)}`]; // a mixed pump on a target: +2/-1, -1/+1
    if((b[0]==='-'||a[0]==='-')&&a!==b){if(all&&!k&&q.who!=="Y"&&!q.other&&!/x/i.test(a+b)&&!/target/.test(w))return[`W,c,~${+a}/${+b},${q.who==='O'?'O':'A'},${q.flt==='Creature'?'':q.flt}`];return null}
    if(b[0]==='-'||(a[0]==='-'&&!all))return all?[`W,c,${c(b)},${q.who==='O'?'O':'A'},${q.flt==='Creature'?'':q.flt}${q.other?',o':''}`]:b[0]==='-'&&/target/.test(w)?[`K,c,${c(b)},1,,${q.flt==='Creature'?'':q.flt}${q.who==='O'?',O':q.who==='Y'?',Y':''}`]:null;
    if(/^all creatures$/.test(w)&&!/-|x/i.test(a+b))return[`B,${c(a)},${c(b)},${k},,,A`];
    if(/^attacking creatures(?: you control)?$/.test(w))return[`B,${c(a)},${c(b)},${k},atkr`];
    if(!/target/.test(w)&&!/[!:;]/.test(q.flt)&&(q.who==='Y'||/^(attacking|blocking) /.test(w))&&/creature|s$|s you control$|^each \w+ you control$/.test(w)){const ot=/^(other|each other|all other) /.test(w);const F=q.flt.split('/').map(x=>x==='Creature'?'':x.replace('Creature.','').replace('.Creature','')).join('/'),z=/^attacking /.test(w)?'atkr':/^blocking /.test(w)?'blkr':'';const G2=[...new Set([z,...F.split('.')].filter(Boolean))].join('.');if(!/\//.test(F)||!z)return[`B,${c(a)},${c(b)},${k}${G2||ot?','+G2:''}${ot?',o':''}`]}
    return all?(q.who==='Y'&&q.flt==='Creature'?[`B,${c(a)},${c(b)},${k}${/^other /.test(w)?',,o':''}`]:null):/target/.test(w)?(pF(q)==null?null:[`p,${c(a)},${c(b)},${k}${pF(q)}`]):null}
  if(R('(.+?) gains? (.+?) until end of turn')){const k=lkw(m[2]);if(!k)return null;const w=m[1].toLowerCase();if(/^(~|it|this creature|that creature)$/.test(w))return[`b,0,0,${k}${w==='it'?',I':w==='that creature'?',C':''}`];if(w==='all creatures')return[`B,0,0,${k},,,A`];q=lnp(w)||lnp(m[1]);return!q?null:/target/.test(w)?(pF(q)==null?null:[`p,0,0,${k}${pF(q)}`]):q.who==='Y'&&q.flt==='Creature'?[`B,0,0,${k}${/^other /.test(w)?',,o':''}`]:q.who==='Y'&&/^(other )?\w+s you control$/.test(w)&&/^[A-Z][a-z]+(\.Creature)?$/.test(q.flt)&&!/^(Artifact|Enchantment|Land|Planeswalker|Permanent|Battle)$/.test(q.flt)?[`B,0,0,${k},${q.flt.replace('.Creature','')}${/^other /.test(w)?',o':''}`]:q.who==='Y'&&/^(?:other )?(?:non-?\w+ creatures|tokens|creature tokens) you control$/i.test(w)&&!/[/,!:;@]/.test(q.flt)?[`B,0,0,${k},${/^(?:other )?tokens/.test(w)?'P*.token':q.flt}${/^other /.test(w)?',o':''}`]:null}
  if(m=s.match(/^(put \w+ \+1\/\+1 counters? on each creature you control) and (\w+ loyalty counters? on each (?:other )?planeswalker you control)$/i)){const x=lcl0(m[1],X),y=lcl0('put '+m[2],X);return x&&y&&[...x,...y]}
  if(m=s.match(new RegExp('^put '+LNR+' '+LKI+' counters? on (.+)$','i'))){/* the count is the number of targets: "… on each of up to X target creatures, where X is …" */if(cnt&&ln(m[1])!=='x'&&/^each of up to x /i.test(m[3])){const r=lput(ln(m[1]),m[2],m[3],X);if(!r||r.length!==1||!/,x$/.test(r[0]))return null;LCL_CNT=0;return[r[0].replace(/,x$/,','+cnt)]}const r=lput(N(m[1]),m[2],m[3],X);if(r)return r;return null}
  if(m=s.match(/^distribute (two|three|four|five) \+1\/\+1 counters among (?:one, two, or three|one or two|any number of) target (.+)$/i)){q=lnp(m[2]);return q?[`P,${ln(m[1])},T,${q.flt==='Creature'?'':q.flt},${/one or two/i.test(s)?2:ln(m[1])},d`]:null}
  if(m=s.match(/^double the number of \+1\/\+1 counters on (.+)$/i)){const w=m[1].toLowerCase();if(/^(~|this creature)$/.test(w))return['dbc,S'];if(w==='it')return['dbc,I'];if(/^that creature$/.test(w))return['dbc,J'];q=lnp(w);return q?[`dbc,${/target/.test(w)?'T':/^each/.test(w)?'A':'S'}${q.flt!=='Creature'?','+q.flt:''}`]:null}
  if(m=s.match(/^proliferate (twice|three times|x times)$/i))return['pr,'+({twice:2,'three times':3,'x times':(LCL_CNT=0,cnt||'x')})[m[1].toLowerCase()]];
  if(m=s.match(/^(bolster|adapt|monstrosity) (\d+|x)$/i))return[({bolster:'bol',adapt:'adp',monstrosity:'mons'})[m[1].toLowerCase()]+','+N(m[2])];
  if(m=s.match(/^support (\d+)$/i))return[`P,1,T,,${m[1]}`];if(m=s.match(/^(?:~|it|this creature) endures (\d+|x)$/i))return null;
  if(m=s.match(new RegExp('^remove '+LNR+' '+LKI+' counters? from (~|it|this \\w+)$','i'))){const k=lck(m[2]);return k&&!/^loy$/.test(k)?['rmc,'+(CTG.test(k)?k:'qc')+','+N(m[1])]:null}
  if(m=s.match(/^(?:you )?get ((?:\{E\})+)$/i))return['spm,energy,'+m[1].length/3+',Y'];if(/^(?:you )?get an experience counter$/i.test(s))return['spm,experience,1,Y'];
  if(m=s.match(new RegExp('^(.+?) gets? '+LNR+' poison counters?$','i'))){const w=lwho(m[1]);return w?['spm,poison,'+N(m[2])+','+w]:null}
  if(R('tap enchanted (?:creature|permanent|artifact|land)'))return['tpx'];if(m=s.match(/^castgy (instant|sorcery|instant or sorcery)(?: (\d+))?\.?$/i))return[`fg,Y,${{instant:'Instant',sorcery:'Sorcery','instant or sorcery':'Instant/Sorcery'}[m[1]]}${m[2]?(m[1]==='instant or sorcery'?'':'')+'.lt'+(+m[2]+1):''},1`];if(R('transform ~ at the beginning of the next upkeep'))return['nu,tf'];if(R('look at the top card of your library\\. you may put (?:it|that card) (on the bottom(?: of your library)?|into your graveyard)'))return[(/bottom/.test(m[1])?'w':'v')+',1,n'];if(R('(destroy|exile|untap) enchanted (?:creature|permanent|artifact|land)'))return['enx,'+{destroy:'d',exile:'x',untap:'u'}[m[1].toLowerCase()]];if(R("return enchanted (?:creature|permanent) to its owner's hand"))return['enx,h'];
  if(R("tap target creature(?: an opponent controls)?\\. (?:it|that creature) doesn't untap during its controller's next untap step"))return['fz'];
  if(R('venture into the dungeon'))return['vd'];if(R('you take the initiative'))return['ini'];
  if(R('attach (?:it|~) to target creature you control'))return['at'];
  if(R('untap (.+)')){const w=m[1].toLowerCase();if(/^(~|it|this \w+|that creature)$/.test(w))return['us'+(w==='it'?',I':w==='that creature'?',C':'')];q=lnp(w);return!q||q.who==='O'&&/target/.test(w)?null:/target/.test(w)?[`ut,${q.who==='Y'&&q.flt!=='Creature'&&!/[/!]/.test(q.flt)?(q.flt?q.flt+'.':'')+'mine':q.flt}`]:q.who==='Y'?[`n,${q.flt}`]:null}
  if(m=s.match(/^tap (?:up to one )?(target [^.]+?)(?: and|\. (?:then )?) ?put (a|two|three|four|five|X) stun counters? on (?:it|that (?:creature|permanent))(?:, where X is (.+))?$/i)){q=lnp(m[1]);const k=/^x$/i.test(m[2])?(m[3]?lcount(m[3]):'x'):m[3]?null:ln(m[2]);return q&&q.who!=='Y'&&k&&!/[!:;,#@]/.test(q.flt)?[...(lcl0('tap '+m[1],X)||[]),`ct,stun,${k},Z`]:null}
  if(R('tap (up to (?:one|two) )?(target .+)')){q=lnp(m[2]);if(/two/.test(m[1]||'')||!q||q.who==='Y'||q.other)return null;const F=[...q.flt.split('/').length>1?[]:q.flt.split('.').filter(x=>x&&!/^(Creature|Artifact|Land|Enchantment|Permanent|Planeswalker)$/.test(x)),...(q.who==='O'?['opp']:[])].join('.');if(q.flt.includes('/')&&q.flt.split('/').some(x=>x.includes('.')))return null;return[`t,${q.ts}${F?','+F:''}`]}
  if(R('(?:you may )?tap or untap (target (?:creature|permanent|artifact|land|artifact or creature|artifact, creature, or land))')){q=lnp(m[1]);return q&&q.who==='A'?[`tou,${q.ts}`]:null}
  if(R('add (.+)')){const a=[...m[1].matchAll(/\{(.)\}/g)].map(x=>x[1]);if(cnt&&!(a.length===1&&/^\{.\}$/.test(m[1].trim())))return null;if(a.length&&/^(\{.\})+$/.test(m[1].trim())&&new Set(a).size===1)return LCL_CNT=0,[`M,${a[0]},${cnt||a.length}`];if(/^one mana of any color$/i.test(m[1]))return['M,WUBRG,1'];if(/^(two|three) mana (?:of any one color|in any combination of colors)$/i.test(m[1]))return[`M,WUBRG,${/two/i.test(m[1])?2:3}`];return null}
  if(R('(?:~|it|this creature) fights (?:up to one )?(?:other |another )?target creature(?: you don\'t control| an opponent controls)?'))return['F,S'];if(R("target creature you control fights (?:another )?target creature(?: you don't control| an opponent controls)?"))return['F,C'];
  // make someone sacrifice
  if(R('sacrifice (a|an|two|three) (.+?)( other than ~)?')){q=lnp(m[2]);return q&&q.who!=='O'&&!/[!:;]/.test(q.flt)&&!/target/.test(m[2])?[`E,${q.ts},${ln(m[1])},Y,${/^(Creature|Artifact|Enchantment|Planeswalker|Land|\/)*$/.test(q.flt)?'':q.flt}${m[3]?',o':''}`]:null}
  if(R('(.+?) sacrifices? # (.+)')){const w=lwho(m[1]);q=lnp(m[3].replace(/ of (?:their|his or her) choice$/,''));return w&&q?[`E,${q.ts},${N(m[2])},${w},${/^(Creature|Artifact|Enchantment|Planeswalker|Land|\/)*$/.test(q.flt)?'':q.flt}`]:null}
  // search the library
  if(R('search your library for (?:up to )?# (.+?) cards?( with (?:mana value|power|toughness) \\w+ or (?:less|greater))?,(?: reveal (?:it|that card|them|those cards),)? (?:and )?put (?:it|that card|them|those cards|one|that permanent) (onto the battlefield|into your hand|into your graveyard|on top)( tapped)?(?:,? (?:then )?shuffle(?: your library)?)?')){n=ln(m[1]);const wq=m[3]||'';m.splice(3,1);const k=m[2].toLowerCase(),h=/hand/i.test(m[3]),b=/battlefield/i.test(m[3]);if(wq&&/land|plains|island|swamp|mountain|forest/.test(k))return null;if(/land|plains|island|swamp|mountain|forest/.test(k)){if(!b&&!h)return null;let LF='';if(!/^basic lands?$/.test(k)){const q2=lnp(k+' card');if(!q2||q2.who==='O'||/[!:;,#]/.test(q2.flt)||!q2.flt)return null;LF=q2.flt.replace(/\.Card\b/g,'')}return[`R,${n},${b?'b':'h'}${LF?','+LF:''}`]}const z=b?'b':h?'h':/graveyard/i.test(m[3])?'g':'t';if(m[4]&&b)return null;let F='';if(!/^cards?$/.test(k)||wq){const q2=lnp((/^cards?$/.test(k)?'card':k+' card')+wq);if(!q2||/[!:;,]/.test(q2.flt))return null;F=q2.flt==='caepl'?'':q2.flt.replace(/\.Card\b/g,'');/* "a permanent card" is no instant or sorcery */if(/^permanents?$/i.test(k))F=F?'perm.'+F:'perm'}return[`U,${z},${n},${F}`]}
  if(R('(?:you may )?search both zones for (.+?) to (hand|play)')){const q=lnp(m[1]);return q&&q.who==='A'&&!/[!:;,]/.test(q.flt)?[`slg,${q.flt},${/hand/i.test(m[2])?'h':'b'}`]:null}
  if(R('search your library for (?:a|an) (?:(.+?) )?card,(?: reveal it,)? then shuffle and put (?:that|the) card on top')){const q2=!m[1]?{flt:''}:lnp(m[1]+' card');if(!q2||/[!:;,]/.test(q2.flt))return null;return[`U,t,1,${q2.flt==='caepl'?'':q2.flt}`]}
  /* "discard two cards unless you discard an artifact card" (Thirst for Knowledge): thr,FILTER */if(R('discard two cards unless you discard (?:a|an) (.+?) card')){const q2=lnp(m[1]+' card');if(!q2||q2.who==='O'||!q2.flt||/[!:;,#]/.test(q2.flt))return null;return['thr,'+q2.flt.replace(/\.Card\b/g,'')]}
  if(R('search your library for a card, put (?:it|that card) into your hand')||R('search your library for a card and put that card into your hand'))return['U'];
  // graveyard
  if(R('return target card from your graveyard to your hand'))return['h,1,,h'];
  /* "put target (creature) card from your graveyard on top of your library" (Reclaim): h with t */if(R('put target (?:(.+?) )?card from your graveyard on top of your library')){const q2=m[1]?lnp(m[1]+' card'):{flt:''};if(!q2||/[!:;,]/.test(q2.flt)||m[1]&&!q2.flt)return null;return[`h,1,${q2.flt.replace(/\.Card\b|^Card$/g,'')},t`]}
  if(/^return all /.test(L)&&/from your graveyard to your hand/.test(L))return null; // h returns a number of chosen cards, not all
  if(R('return (?:up to (?:one|two|three) )?(?:# )?(?:other )?(target )?(.+?) cards?(?: with .+?)? from your graveyard to (the battlefield|your hand|the top of your library)(?: tapped)?')){if(/ with (?!mana value)/.test(L))return null;/* only "with mana value N", "N or less", "X" or "X or less": anything else ("less than X") stays open */if(/ with mana value/.test(L)&&!/ with mana value (\d+|x)( or less)? from /i.test(L))return null;const mv=L.match(/with mana value (\d+|x)( or less)? from /i),mvt=mv?(/x/i.test(mv[1])?(mv[2]?'lt#x+1':'eq#x'):mv[2]?'lt'+(+mv[1]+1):'eq'+mv[1]):'';q=lnp(m[3].replace(/^(a|an) /i,''));if(!q)return null;const f=mvt?(q.flt||'perm').split('/').map(x=>x+'.'+mvt).join('/'):q.flt||'',k=L.match(/up to (two|three|four|five|x)\b|^return (two|three|four|five|x)\b/i);n=k?ln(k[1]||k[2]):/^return (?:all|each) /i.test(L)?/battlefield/.test(m[4])?'9':'all':'1';/* "… to the battlefield tapped": J's fourth field t */return/battlefield/.test(m[4])?[`J,${n},Y,${f}${/ tapped$/i.test(L)?',t':''}`]:[`h,${n},${f},${/hand/.test(m[4])?'h':'t'}`]}
  if(R('put target (.+?) card from (?:a|any) graveyard onto the battlefield under your control')){q=lnp(m[1]);return q&&[`J,1,A,${q.flt}`]}
  if(R('return (?:~|it|this card) (?:from your graveyard )?to (?:your|its owner\'s) hand'))return['i'];
  // from hand onto the battlefield
  // several cards from the hand onto the battlefield, discarding up to N, imprint (requests 305 to 307)
  if(R('(?:you may )?put (any number of|up to (?:two|three|four|five|six|seven|x)) (.+?) cards from your hand onto the battlefield( tapped)?')){q=lnp(m[2]+' card');const n=/^any/i.test(m[1])?99:ln(m[1].slice(6));return q&&!q.other&&/^\d+$/.test(n)&&!/[!:;,]/.test(q.flt||'')?[`pa,${n},${/^permanent$/i.test(m[2])?'perm':q.flt},${m[3]?'t':''}`]:null}
  if(R('discard up to #(?: cards?)?, then draw that many(?: cards)?')&&/^\d+$/.test(ln(m[1])))return[`dar,0,,${ln(m[1])}`];
  if(R('(?:you may )?exile an? ((?:instant|sorcery|instant or sorcery) card(?: with mana value \\d+ or less)?) from your hand')){q=lnp(m[1]);return q?.flt&&!q.other&&/^(Instant|Sorcery)/.test(q.flt)&&!/[!:;,]/.test(q.flt)?['imp,'+q.flt]:null}
  if(R('(?:you may )?copy the exiled card\\. If you do, you may cast the copy without paying its mana cost'))return['cci'];
  /* pl puts a land in tapped unless its third field is u; pa puts a permanent in untapped unless its third field is set */if(R('put (?:a|an) (.+?) card from your hand onto the battlefield( tapped)?')){q=lnp(m[1]);return q&&[/^land$/i.test(m[1])?(m[2]?'pl,1':'pl,1,,u'):`pa,1,${q.flt},${m[2]?'t':''}`]}
  // tokens
  if(R('(?:(each opponent|each player|you) )?gets? an emblem (emblspec[a-z]+)(?: for (now|once|longonce|longeronce|longer|long)( on it)?)?')){if(m[3]){const z=quoteSpec(m[2].toLowerCase());return z&&[`emb,${z},,${{now:'t',once:'t1',long:'u',longonce:'u1',longer:'n',longeronce:'n1'}[m[3].toLowerCase()]}${m[4]?',Z':''}`]}const z=quoteSpec(m[2].toLowerCase()),w=(m[1]||'you').toLowerCase();return z&&[`emb,${z}${w==='you'?'':w==='each opponent'?',O':',A'}`]}
  if(R('(?:you )?create # (tapped )?(.+?) (?:artifact )?tokens?(?: with (.+?))?( that\'s tapped and attacking| that are tapped and attacking)?')){n=N(m[1]);let d=m[3].toLowerCase();if(!n)return null;const tf=m[5]?',a':m[2]?',t':'';
    if(NT[d])return[`O,${n},${tokSpec(cap1(d))},Y${tf}`];
    if(/^tokspec[a-z]+$/.test(d)){let z=quoteSpec(d);if(!z)return null;if(m[4]){const k=lkw(m[4]),q=z.split('~');if(k==null)return null;q[3]+=k;z=q.join('~')}return[`O,${n},${z},Y${tf}`]}
    const p=d.match(/^(?:legendary )?(\d+|x)\/(\d+|x) (.+?) (artifact |enchantment )?creature$/);if(!p||/x/.test(p[1]+p[2]))return null;const c=lcols(p[3]);const ty=p[3].replace(/\b(white|blue|black|red|green|colorless|and|multicolored)\b,?/g,' ').trim().split(/\s+/).map(w=>w==='artifact'||w==='enchantment'?null:sing(w)||cap1(w)).filter(Boolean).join(' ');const k=m[4]?lkw(m[4].replace(/"[^"]*"/g,'').trim()):'';if(k==null||/"/.test(s)||!ty)return null;
    return[`O,${n},${tokSpec(ty,p[1]+'/'+p[2],c,k,'Token '+(/artifact/.test(d)?'Artifact ':'')+(/enchantment creature$/.test(d)?'Enchantment ':'')+'Creature '+ty)},Y${tf}`]}
  if(m=s.match(/^create a token that's a copy of (target .+?), except it has haste and "at the beginning of the end step, (sacrifice|exile) ~\.?"$/i)){q=lnp(m[1].toLowerCase());return q&&!/[!:;]/.test(q.flt)?[`cp,${q.who==='Y'?'T':'A'},${q.flt},${/sac/i.test(m[2])?'s':'x'},H,,`]:null}
  if(R("create a token that's a copy of (equipped|enchanted) creature(?:, except (?:the token|it) isn't legendary(?: if (?:equipped|enchanted) creature is legendary)?)?(\\. (?:that token|it) gains haste)?"))return[`cp,X,,,${m[2]?'H':''},,`];if(R("create a token that's a copy of (.+)")){const w=m[1].toLowerCase();if(/^(~|it|this creature)$/.test(w))return['cp,S,,,,,'];q=/except|,/.test(w)?null:lnp(w);return q?[`cp,${q.who==='Y'?'T':'A'},${q.flt},,,,`]:null}
  if(R('exile (?:another )?(target .+? you control), then return (?:it|that card|that permanent) to the battlefield(?: under (?:its owner\'s|your|their owner\'s) control)?')){q=lnp(m[1]);if(!q||/[!:;,@#]/.test(q.flt))return null;const F=[q.flt,/^exile another /i.test(s)?'oth':''].filter(Boolean).join('.');return[flickOne(F,s)]}
  if(R('transform ~')||R('transform it'))return['tf'];
  return null}
const cap1=s=>s.replace(/(^|\s)\w/g,x=>x.toUpperCase());
const lwho=s=>({'each opponent':'O','your opponents':'O','each player':'A','target player':'T','target opponent':'T','you':'Y','that player':'X','defending player':'F','its controller':'X','each other player':'O','that creature\'s controller':'X'})[s.toLowerCase().trim()]||null;
function ldmg(n,w){w=w.toLowerCase().trim();let q;{const d=w.match(/^(.+?) and (\d+) damage to (.+)$/);if(d){if(/other/.test(d[3]))return null;const x=ldmg(n,d[1]),y=ldmg(d[2],d[3]);return x&&y?[...x,...y]:null}}if(/ and /.test(w)){const a=w.split(/ and /).map(x=>ldmg(n,x));return a.every(Boolean)?a.flat():null}
  if(/^any target$|^any other target$/.test(w))return[`K,cpf,#${n},1,,${w==='any target'?'':'perm.oth'}`];if(/^target player or planeswalker$/.test(w))return[`K,fp,#${n},1,,`];const p=lwho(w.replace(/ or planeswalker$/,''));if(p)return[`L,${n},${p},d`];/* damage, not loss of life: lifelink, prevention and damage triggers see it */
  if(/^target /.test(w)||/^up to one target/.test(w)){if(/\b(?:target|or|one) (?:player|opponent)\b|\bplayer or\b|\bopponent or\b/.test(w))return[`K,cpf,#${n},1,,`];q=lnp(w);return q&&[`K,${q.ts},#${n},1,,${/^(Creature|Planeswalker|\/)*$/.test(q.flt)?'':q.flt}${q.who==='O'?',O':q.who==='Y'?',Y':''}`]}
  if(/^each /.test(w)){/* request 217: the creatures of the player of the trigger or of the defending player */const PL=w.match(/ (that|defending) player controls$/);q=lnp(w);if(!q||q.other&&!/^each other (creature|creature you control|creature your opponents control)$/.test(w)||!/c/.test(q.ts))return null;const F=q.who==='Y'?[q.flt==='Creature'?'':q.flt,'mine'].filter(Boolean).join('.'):q.flt==='Creature'?'':q.flt;if(q.who==='Y'&&/\//.test(q.flt))return null;return[`W,${q.ts.replace(/[^cp]/g,'')},#${n},${PL?PL[1]==='that'?'X':'F':q.who==='O'?'O':'A'},${F}${q.other?',o':''}`]}return null}
const QT=s=>'?,'+s.replace(/ ?⟦(\d+)!(\d*|\+)⟧ /g,(_,a,b)=>` ${a}${b==='+'||!b?b:'–'+b}: `).replace(/,/g,'‚').replace(/;/g,';').replace(/[\t\n]/g,' ').slice(0,260);
// whole effect text → {fx, ok}
// request 230: effects that wait for your next upkeep or main phase, and "… target spell if it's blue"
function llater(t){
  let m,r;
  const whole=x=>{const e=leff(x);return e.ok&&!e.pay&&!e.cnd&&e.fx.length?e.fx:null};
  if(m=t.match(/^(.*?)\s*At the beginning of your next upkeep, pay ((?:\{[^}]+\})+)\. If you don't, you lose the game\.?$/s)){
    const head=m[1]?whole(m[1]):[];return head&&{fx:[...head,'dly,u,pct,'+m[2].replace(/[{}]/g,'')],ok:1,cnd:''}}
  if(m=t.match(/^(Counter target [^.]+\.)\s*At the beginning of your next main phase, add an amount of \{C\} equal to that spell's mana value\.?$/)){
    const head=whole(m[1]);return head&&{fx:[...head,'dly,m,M,C,Tm'],ok:1,cnd:''}}
  if(m=t.match(/^At the beginning of your next (upkeep|main phase), ([^.]+\.)$/)){
    const e=whole(m[2][0].toUpperCase()+m[2].slice(1));
    return e&&e.every(x=>/^(?:[DH],\d+(?:,Y)?|L,\d+,Y|Q,\d+,Y(?:,r)?|M,[WUBRGC],\d+)$/.test(x))?{fx:e.map(x=>'dly,'+(m[1]==='upkeep'?'u,':'m,')+x),ok:1,cnd:''}:null}
  if(m=t.match(/^(.*?)\s*At the beginning of the next end step, ([^.]+\.)$/s)){
    const head=m[1]?whole(m[1]):[],e=head&&whole(m[2][0].toUpperCase()+m[2].slice(1));
    if(e&&e.every(x=>/^(?:[DH],\d+(?:,Y)?|L,\d+,Y|Q,\d+,Y|utl,\d+)$/.test(x)))return{fx:[...head,...e.map(x=>'ez,'+x)],ok:1,cnd:''}}
  if(m=t.match(/^((?:Counter|Destroy) target [^.]+?) if it's (white|blue|black|red|green)\.(.*)$/s)){
    const e=whole(m[1]+'.'+m[3]);if(!e)return null;
    const [op,...a]=e[0].split(','),k=op==='C'?2:op==='K'?4:0;if(!k||(a[k]||'').includes('/'))return null;
    while(a.length<=k)a.push('');a[k]=(a[k]?a[k]+'.':'')+'if'+m[2][0].toUpperCase()+m[2].slice(1);
    return{fx:[[op,...a].join(','),...e.slice(1)],ok:1,cnd:''}}
  return null}
/* request 271: effects on creatures "until your next turn". The sentence is read as if it ended this turn, then its effects get the
   mark yn. "Detain" and "can't attack or block, and its activated abilities can't be activated" are tgp,FILTER,SIDE,lock. */
function lnext(t){
  const count={'up to two ':2,'up to three ':3,'two ':2};
  t=t.replace(/(^|\. )Choose (target [^.]+)\. Until your next turn, it can't attack or block,? and its activated abilities can't be activated(?=\.|$)/g,(w,a,x)=>a+'Detain '+x)
    .replace(/(^|\. )Until your next turn, (target [^.,]+?) can't attack or block,? and its activated abilities can't be activated(?=\.|$)/g,(w,a,x)=>a+'Detain '+x)
    .replace(/(^|\. )Until your next turn, ([^.]+?)(?=\.|$)/g,(w,a,x)=>a+x[0].toUpperCase()+x.slice(1)+' until your next turn');
  if((t.match(/until your next turn/g)||[]).length>4)return null;
  const parts=t.match(/[^.]+\.?\s*/g)||[],fx=[];let before='',cnd='',pay;
  for(const part of parts){
    const one=part.trim().replace(/\.$/,'');let m;
    if(/^(?:it's|they're) still (?:a land|lands)$/i.test(one))continue;
    if(m=one.match(/^(?:it |you )?detains? (up to two |up to three |two |each )?(?:target )?(.+)$/i)){
      const q=lnp(m[2]);
      if(!q||q.who==='Y'||q.other||/[,!:;@]/.test(q.flt)||m[1]!=='each '&&!/ target |^detain target /i.test(' '+one))return null;
      const flt=q.flt==='caepl'?'':q.flt;
      if(m[1]==='each ')fx.push(`dtn,${flt},${q.who}`);
      else fx.push(`tgp,${flt},${q.who},lock${count[m[1]?.toLowerCase()]?','+count[m[1].toLowerCase()]:''}`);
    }else if(/ until your next turn(?:, where X is .+)?$/.test(one)){
      const now=one.replace(/ until your next turn/,/ can't /.test(one)?' this turn':' until end of turn');
      let L=null;
      if(!/\b(?:it|they|that|those|them)\b/i.test(now)||/^it gains? /i.test(now)&&!before){const e=leff(now+'.');if(!e.ok||e.cnd||e.pay)return null;L=e.fx}
      else if(m=now.match(/^It gains (.+) until end of turn$/)){const k=lkw(m[1]);if(!k||!/^(?:!*)(?:J|p|P|pk),/.test(fx.at(-1)||''))return null;L=[`b,0,0,${k},Z`]}
      else{
        const e=leff(before+now+'.');
        if(!e.ok||e.cnd||e.pay||e.fx.length<=fx.length||fx.some((x,k)=>x!==e.fx[k]))return null;
        L=e.fx.slice(fx.length);
      }
      if(!L.length||!L.every(x=>/^!{0,2}(?:p|b|B|nbl|lkw|an|ana|bcr),/.test(x)||/^!{0,2}W,c,~/.test(x)))return null;
      fx.push(...L.map(x=>x+',yn'));
    }else{
      if(/until your next turn|\bdetains? /i.test(one))return null;
      if(/until your next turn|\bdetains? /i.test(before)){
        const e=/\b(?:it|its|they|their|that|those|them)\b/i.test(one)?null:leff(part.trim());
        if(!e?.ok||e.cnd||e.pay)return null;
        fx.push(...e.fx);before+=part.trim()+' ';continue;
      }
      const e=leff(before+part.trim());
      if(!e.ok||before&&(e.cnd||e.pay)||fx.some((x,k)=>x!==e.fx[k]))return null;
      fx.push(...e.fx.slice(fx.length));if(!before){cnd=e.cnd;pay=e.pay}
    }
    before+=part.trim()+' ';
  }
  // "Put a +1/+1 counter on it" after a card came back: that creature
  if(/^J,/.test(fx[0]))for(let k=1;k<fx.length;k++)fx[k]=fx[k].replace(/^(P,[^,]+),I$/,'$1,Z');
  return{fx,ok:1,cnd,pay};
}
/* request 272: "becomes a 3/3 Elemental creature with haste": bcr, for what the older patterns (an, ana) don't read */
function lbec(t){
  if(!/\bbecomes? /.test(t)||/["\u201c][^"]*["\u201c]/.test(t)&&!/creatures? with [^."]*"[^"]+"/.test(t)||/\u27e6|\u2022/.test(t))return null;
  const COL={white:'W',blue:'U',black:'B',red:'R',green:'G',colorless:'C'};
  const still=/ still (?:a |lands)/.test(t);let zero='';
  t=t.replace(/ X can't be 0\./,()=>{zero='z';return''});
  let quote='';
  t=t.replace(/ (?:with|and) "([^"]+)"/,(w,q)=>{quote=q;return''}).replace(/ (?:It's|That's|They're) still (?:a (?:[A-Z]\w+ )?land|lands|a planeswalker)\./g,'').trim();
  let may='';
  t=t.replace(/\. Then you may have it become /,()=>{may='m';return'. It becomes '});
  const m=t.match(/^((?:[^.]+\. )*)([^.]*?\bbecomes? [^.]+)\.?((?: [^.]+\.)*)$/s);
  if(!m)return null;
  let s=m[2],how='p';
  s=s.replace(/^Until end of turn, /,()=>{how='';return''}).replace(/^./,x=>x.toUpperCase());
  // request 283: "becomes an artifact creature with base power and toughness 5/5 and gains flying"
  s=s.replace(/^(.+? becomes? )(an? )?((?:\w+ )*?)(creatures?) with base power and toughness (\d+\/\d+)( in addition to (?:its|their) other types)?(?: until end of turn(?= and gains? ))?(?:(?:,? and|,) gains? ([^".]+?))?(?= until end of turn$|$)/,(w,a,b,ty,cr,pt,add,kws)=>{
    if(!add&&/\b[A-Z]/.test(ty)||!add&&!/\bartifact\b/.test(ty))return w;
    if(/until end of turn and gains/.test(w))how='';
    return a+'a '+pt+' '+ty+cr+(kws?' with '+kws:'')+(add||'');
  });
  let count='';
  s=s.replace(/, where X is (.+)$/,(w,c)=>{count=c;return''}).replace(/ until end of turn$/,()=>{how='';return''});
  let extra=false;
  s=s.replace(/ (?:in addition to (?:its|their) other types|that(?:'s| is| are) still (?:a land|lands|a planeswalker))/,()=>{extra=true;return''}).replace(/ until end of turn$/,()=>{how='';return''});
  const q=s.match(/^(.+?) (?:each )?becomes? (?:an? )?(.*?)(\d+|X)\/(\d+|X) (.*?)creatures?(?: with (.+))?$/);
  if(!q)return null;
  let who='',flt='',side='',lead=m[1].trim();
  const w=q[1].replace(/^If (?:it|~) isn't a creature, (?=it )/,()=>{how+='n';return''}).toLowerCase();
  if(/^(?:~|this (?:creature|land|artifact|enchantment))$/.test(w))who='S';
  else if(/^enchanted (?:land|artifact|forest|island|mountain|plains|swamp)$/.test(w)&&!lead)who='E';
  else if(/^(?:it|that (?:land|artifact|permanent|creature|food))$/.test(w))who=lead?'Z':'S';
  else{
    const c=w.match(/^(?:up to (one|two|three|four) )?target (.+)$/),x=lnp((c?c[2]:w.replace(/^all /,'')).replace(/\bnon-creature\b/,'noncreature'));
    if(!x||x.other||x.who==='O'||/[,!:;@]/.test(x.flt)||lead)return null;
    if(!c&&(!/s(?: you control)?$/.test(w)||/\btargets?\b/.test(w)))return null;
    who=c?'T'+({two:2,three:3,four:4}[c[1]]||''):'A';flt=x.flt==='caepl'?'':x.flt;side=x.who==='Y'?'Y':'';
    if(c&&/^target /.test(c[2]))return null;
  }
  // "Untap target land you control. It becomes …", "Put three +1/+1 counters on target land you control. It becomes …"
  let L=[];
  if(who==='Z'){
    const e=leff(lead);
    if(!e.ok||e.cnd||e.pay||!e.fx.length)return null;
    L=e.fx;
    if(e.fx.length===1&&/^P,[^,]+,[SI]$/.test(e.fx[0]))who='S';
    else if(e.fx.length!==1||!/\btarget /.test(lead)||/\btargets\b|up to (?:two|three)|two target|another target/.test(lead)||!/^(?:P|ut|p),/.test(e.fx[0]))return null;
    if(/^P,/.test(e.fx[0])&&/,\d+$/.test(e.fx[0].replace(/^P,[^,]*,T,[^,]*/,'')))return null;
  }else if(lead)return null;
  let col='',types=[];
  for(const x of (q[2]+' '+q[5]).trim().split(/[ ,]+/).filter(Boolean)){
    if(x==='and')continue;
    if(COL[x])col+=COL[x];
    else if(/^(?:artifact|enchantment|legendary)$/.test(x))types.unshift(x[0].toUpperCase()+x.slice(1));
    else if(/^[A-Z][\w-]+$/.test(x))types.push(x);
    else return null;
  }
  let kw='',words=q[6]||'';
  if(/(?:^| and )all creature types$/.test(words)){if(types.length)return null;types=['*'];words=words.replace(/(?:^|,? and )all creature types$/,'')}
  let rule='';
  words=words.replace(/(?:^|,? and )ward \{(\d+)\}$/,(w,n)=>{rule='N:wd@'+n;return''});
  if(rule&&how)return null;
  if(words){kw=lkw(words.replace(/,$/,''));if(!kw)return null}
  let P=q[3],Q=q[4];
  if(P==='X'||Q==='X'){
    if(P!==Q)return null;
    const c=count?lcount(count):'x';
    if(!c||/[,/!:;]/.test(c))return null;
    P=Q=c;
  }else if(count)return null;
  if(/n/.test(how)&&who!=='Z'&&who!=='S')return null;
  // an enchantment or artifact that "becomes a 4/4 Beast creature" loses its other types; "becomes an artifact creature" keeps them (rule 205.1b)
  const keeps=extra||still||who!=='S'||types.includes('Artifact');
  if(quote){
    if(rule)return null;
    if(how!==''||!/^[STE]$/.test(who))return null;
    const d=learn({n:'~~',cost:'',t:'Creature',pt:'1/1',o:quote.replace(/^./,x=>x.toUpperCase())});
    if(d.un.length||d.kw||d.mana||d.fx.length!==1||/[{;]/.test(d.fx[0]))return null;
    rule=d.fx[0].replace(/,@(?=,|$)/g,',evamt').replace(/,/g,'@');if(/@@?X$/.test(rule))rule=rule.replace(/^(hda:H@evamt)@X$/,'$1@Y');
  }
  how+=may+zero;
  const plain=who==='S'&&!how&&!rule&&/^\d+$/.test(P+Q)&&keeps&&types[0]!=='*';
  const tail=m[3].trim();let R=[];
  if(tail){const e=/\b(?:it|that|they|those)\b/i.test(tail)?null:leff(tail);if(!e?.ok||e.cnd||e.pay)return null;R=e.fx}
  const T=(keeps?'':'=')+types.join(' ');
  if(plain)return{fx:[...L,`an,${P}/${Q},${kw},${types.join(' ')},${col}`.replace(/,+$/,''),...R],ok:1,cnd:''};
  return{fx:[...L,['bcr',who,P+'/'+Q,kw,T,col,how,flt,side,rule].join(',').replace(/,+$/,''),...R],ok:1,cnd:''};
}
/* request 285: "Do A. Then if C, do B.": both are read alone, C is checked when B's turn comes */
function lthen(t){
  const m=t.match(/^(.+?)\. Then,? if ([^.]+?), ([^.]+)\.?$/s);
  if(!m||/["\u201c\u27e6\u2022]|\binstead\b|\botherwise\b/i.test(t)||/\bif /i.test(m[1].replace(/^if [^,]+, /i,'')))return null;
  const own=/\bcounters? (?:on|from) ~$/i.test(m[1])||/^~ [a-z]/.test(m[1])&&!/\btarget\b/.test(m[1]);
  let c=m[2],b=m[3];
  if(own){c=c.replace(/^it (has|is|isn't)\b/,'~ $1').replace(/ on it$/,(w)=>/^there /.test(c)?' on ~':w);b=b.replace(/^(transform|sacrifice|exile|untap) it$/,'$1 ~').replace(/^it (?=deals|becomes)/,'~ ')}
  else if(/\b(?:it|that|they|those)\b/i.test(c)||/\b(?:it|that creature|that player|them)\b/i.test(b))return null;
  if(/\bthat token\b/i.test(b))return null;
  // "remove them and transform it", "sacrifice it and draw two cards": the condition is asked for each part, so the part that changes it comes last
  const k=lasl(c),up=z=>z.replace(/^./,y=>y.toUpperCase())+'.';let last='';
  if(own){
    const r=b.match(/^remove (?:them|those counters|all of them) and (.+)$/i),q=k?.match(/^(?:cn|cth)!?([a-z]+)!\d+$/),s=b.match(/^sacrifice (?:it|~) and (.+)$/i);
    if(r){if(!q||/\band\b/.test(r[1])&&!/^create /i.test(r[1]))return null;last=(z=>/^N:qn,/.test(z)?'':z)('rmc,'+q[1]+',a');b=r[1].replace(/^(transform|sacrifice|exile|untap) it$/,'$1 ~').replace(/^it (?=deals|becomes)/,'~ ')}
    else if(s){last='ss';b=s[1]}
  }
  const x=leffAll(m[1]+'.'),y=leffAll(up(b));
  if(!k||/^\?|[?>~&]/.test(k)||!x.ok||!y.ok||/>/.test(x.cnd||'')||y.cnd||x.pay||y.pay||!x.fx.length||!y.fx.length)return null;
  if([...x.fx,...y.fx].some(z=>/^\?|^!/.test(z)))return null;
  // several parts, the first of which would change what is asked for
  if(y.fx.length>1&&/^\^?(?:cn|slf|h0|gy)/.test(k))return null;
  return{fx:[...x.fx,...y.fx.map(z=>'?>'+k+':'+z),...(last?['?>'+k+':'+last]:[])],ok:1,cnd:x.cnd||''};
}
/* request 286: "Exile/discard/mill … If a creature card was exiled this way, …", "For each land card milled this way, …": the engine remembers
   the cards (amounts xl., dl., ml.). LWAY holds what the first part really records: x exiled, d discarded, m milled */
let LWAY='',LPHASE=0,LINKED=false;
// A cost or effect with a number its player chooses ("Sacrifice X creatures", "Discard any number of cards"): what is chosen. "each creature
// sacrificed this way" is that number (x for a cost, mn after the effect mny).
let LVAR='';
const lvarNoun=n=>{const o=x=>x.toLowerCase().replace(/^(?:other|untapped) /,'').replace(/ies\b/g,'y').replace(/s\b/g,'').trim(),w=o(n),v=o(LVAR);return w==='card'||w==='permanent'||w===v||v.split(/ (?:and\/or|and|or) |, /).includes(w)||w==='creature'&&/creature/.test(v)};
// "X creatures", "any number of white cards", "one or more other lands": the filter for lnp and whether it says "other"
const LVN='(X|any number of|one or more)';
function lvarFlt(phrase,card){
  if(/\b(?:total|among|with|each|targets?|different|that|chosen)\b/i.test(phrase))return null;
  let p=phrase.replace(/ and\/or /g,' or '),oth=/^other /i.test(p);p=p.replace(/^other /i,'');
  if(card){p=p.replace(/ ?cards?$/i,'').trim();if(!p)return{flt:'',oth}}
  const q=lnp(card?p+' card':p);
  if(!q||q.who==='O'||/[!:;&,#+*]/.test(q.flt))return null;
  const flt=card?q.flt.replace(/\.?Card$/,'').replace(/^Card\.?/,''):q.flt||(/^permanents?$/i.test(p)?'':null);
  return flt==null||card&&!flt?null:{flt,oth:oth||q.other};
}
function lvarCost(p){
  const m=p.match(new RegExp('^(sacrifice|discard|tap|exile|return) '+LVN+' (.+)$','i'));if(!m)return null;
  const act=m[1].toLowerCase(),n=/^one/i.test(m[2])?'x1':'x';let w=m[3],q,r='';
  if(act==='discard'){const rnd=/ at random$/i.test(w);w=w.replace(/ at random$/i,'');if(!/cards?$/i.test(w)||!(q=lvarFlt(w,1)))return null;r='&D!'+n+(q.flt||rnd?'!'+q.flt:'')+(rnd?'!r':'')}
  else if(act==='exile'){const g=w.match(/^(.*?cards?) from your (graveyard|hand)$/i);if(!g||!(q=lvarFlt(g[1],1)))return null;w=g[1];r=`&${/hand/i.test(g[2])?'H':'G'}!${q.flt}!${n}`}
  else if(act==='return'){const g=w.match(/^(.+?) you control to (?:its|their) owner's hand$/i);if(!g||!(q=lvarFlt(g[1])))return null;w=g[1];r=`&R!${q.flt||'Permanent'}!${n}${q.oth?'!o':''}`}
  else{if(act==='tap'&&!/^untapped .+ you control$/i.test(w))return null;w=w.replace(/^untapped /i,'').replace(/ you control$/i,'');if(!(q=lvarFlt(w)))return null;r=`&${act==='tap'?'T':'S'}!${q.flt||'Permanent'}!${n}${q.oth?'!o':''}`}
  LVAR=w.replace(/ cards?$/i,'')||'card';
  return r;
}
// "Sacrifice any number of lands, then …", "you may discard any number of cards. If you do, …" (op mny)
function lany(t){
  const m=t.trim().match(/^(?:then )?(you may )?(sacrifice|discard|tap|exile|return) (any number of|one or more) ([^.]+?)(?:(?:, then |\. (?:Then )?)([\s\S]+)|\.?)$/i);
  if(!m||/one or more/i.test(m[3])&&!m[1]||/\bX\b|\{X\}|["\u2022\u27e6]/.test(t))return null;
  const act=m[2].toLowerCase();let w=m[4],q;
  if(act==='discard'){if(!/cards?$/i.test(w)||!(q=lvarFlt(w,1)))return null}
  else if(act==='exile'){const g=w.match(/^(.*?cards?) from your graveyard$/i);if(!g||!(q=lvarFlt(w=g[1],1)))return null}
  else if(act==='return'){const g=w.match(/^(.+?) you control to (?:its|their) owners?'s? hands?$/i);if(!g||!(q=lvarFlt(w=g[1])))return null}
  else{if(act==='tap'&&!/^(?:other )?untapped .+ you control$/i.test(w))return null;w=w.replace(/^(other )?untapped /i,'$1').replace(/ you control$/i,'');if(!(q=lvarFlt(w)))return null}
  const flt=[q.flt,q.oth?'oth':''].filter(Boolean).join('.'),A=`mny,${{sacrifice:'s',discard:'d',tap:'t',exile:'x',return:'h'}[act]},${flt}`;
  if(!m[5])return{fx:[A],ok:1};
  let b=m[5].trim(),c='';
  const d=b.match(/^(?:If|When) you do, /i);if(d){b=b.slice(d[0].length);c='?>mn!1:'}
  if(/^(?:for each )?.*\b(?:those|them|they|their|instead|total|otherwise)\b/i.test(b)&&!/^search your library/i.test(b))return null;
  b=upper(b).replace(/\bthat (?:many|much)\b/gi,'X');
  const keep=LVAR;let B;
  LVAR=w.replace(/ cards?$/i,'')||'card';
  try{B=lone(b)||(z=>z&&lone(z))(b.replace(/ for each (.+? this way)(?=\.|,)/,(s,n)=>s))}finally{LVAR=keep}
  if(!B||B.some(x=>/^[!?]|^C,/.test(x)/* a counter spell sets its price when it is cast */)||!B.some(x=>LVX.test(x)))return null;
  const L=B.map(x=>x.replace(LVXG,'$1mn'));
  if(/^When/i.test(d?.[0]||''))return L.some(x=>/@/.test(x))?null:{fx:[A,'wyd,,'+L.map(x=>'?mn!1:'+x.replace(/,/g,'@')).join(',')],ok:1};
  return{fx:[A,...L.map(x=>c+x)],ok:1};
}
const LVX=/(?:^|[,#!-])x(?=$|[,*+!\/])/,LVXG=/((?:^|[,#!-]))x(?=$|[,*+!\/])/g;
const lwayOf=fx=>[...new Set(fx.map(z=>z.replace(/^\?[^:]*:/,'')).map(z=>/^(?:G|xi|xt|im)(?:,|$)|^I,[^,]*,[^,]*,x|^Q,[^,]*,[^,]*,c,[^,]*,x/.test(z)?'x':/^I,/.test(z)?'m':/^Q,/.test(z)?'d':/^(?:K,[^,]*,#|F,C,,1)/.test(z)?'e':/^(?:[KW],[^,]*,d(?:,|$)|apc,d,)/.test(z)?'k':/^E,/.test(z)?'s':/^(?:dg,[^,]*,[^,]*,hand|U,h)(?:,|$)/.test(z)?'t':''))].join('');
function lway(t){
  if(LWAY||!/\bthis way\b/i.test(t)||/["\u201c\u27e6\u2022]|\binstead\b|\bwould\b|\bchoose one\b|\bthose cards\b/i.test(t))return null;
  const S=t.trim().replace(/\.$/,'').split(/\. /);let k=S.findIndex(s=>/\bthis way\b/i.test(s));
  const up=z=>z.replace(/^./,y=>y.toUpperCase());
  if(/, then (?!if|for each)/i.test(S[k])&&!/^(?:if|for each) /i.test(S[k])){const i=S[k].search(/, then /i);S.splice(k,1,S[k].slice(0,i),up(S[k].slice(i+7)));k++}
  else if(/, then for each /i.test(S[k])){const i=S[k].search(/, then /i);S.splice(k,1,S[k].slice(0,i),up(S[k].slice(i+7)));k++}
  if(!k||/\bthis way\b/i.test(S.slice(0,k).join(' ')))return null;
  let h;LWAY='?';try{h=leffAll(S.slice(0,k).join('. ')+'.')}finally{LWAY=''}
  if(!h.ok||!h.fx.length||h.fx.some(z=>/^\?,|^\?$/.test(z)))return null;
  const rec=lwayOf(h.fx);if(!rec)return null;
  const N={a:1,an:1,'one or more':1,'at least one':1,two:2,three:3,four:4},V={exiled:'x',exile:'x',discarded:'d',discard:'d',milled:'m',mill:'m'};
  const out=[...h.fx];let last=null;LWAY=rec;
  try{
    for(let s of S.slice(k)){
      s=s.replace(/^Then /i,'');
      let m,c='',e=s;
      if(!LWAY.length)return null;
      // the last effect's flag R: what it dealt damage to can't be regenerated this turn
      if(/^(?:A creature|Creatures) dealt damage this way can't be regenerated this turn$/i.test(s)){
        const j=out.findIndex(z=>/^(?:K,[^,]*,#|W,[^,]*,#)/.test(z)),y=j>=0&&out[j].split(','),w=y&&(y[0]==='K'?7:6);
        if(!y||y[w])return null;
        while(y.length<w)y.push('');y[w]='R';out[j]=y.join(',');last=null;continue;
      }
      // "When you discard a nonland card this way, …": a trigger of its own
      if(m=s.match(/^When you discard (?:a|an|one or more) (.*?)cards? this way, (.+)$/i)){
        if(!rec.includes('d')||h.fx.some(z=>/^(?:\?[^:]*:)?Q,[^,]*,(?!Y)/.test(z))||/\b(?:it|its|those|them|they|their|that)\b/i.test(m[2]))return null;
        let F='';if(m[1].trim()){const q=lnp(m[1].trim()+' card');if(!q||q.other||q.who!=='A'||!q.flt||/[!:;#,+*&]/.test(q.flt))return null;F=q.flt.replace(/\.Card\b/g,'')}
        const r=leffAll(up(m[2])+'.');
        if(!r.ok||r.cnd||r.pay||!r.fx.length||r.fx.some(z=>/^\?|^!|@/.test(z)))return null;
        out.push('wyd,,'+r.fx.map(z=>`?evn!dl.${F}!1:`+z.replace(/,/g,'@')).join(','));last=null;continue;
      }
      if(m=s.match(/^If excess damage (?:was|is) dealt(?: to (that creature|a creature|that permanent|a permanent))? this way, (.+)$/i)){
        if(!rec.includes('e')||/creature/.test(m[1]||'')&&h.fx.some(z=>/^K,(?!c,|cpf,)/.test(z)))return null;
        c='evn!exs!1';e=m[2];last=c;
      }
      else if(m=s.match(/^If (?:that (creature|permanent|artifact|land|enchantment)|it) (dies|died|(?:is|was) destroyed|(?:is|was) put into a graveyard) this way, (.+)$/i)){
        if(!rec.includes('k'))return null;
        c=`evn!${/destroyed/.test(m[2])?'kl':'kd'}.!1`;e=m[3];last=c;
      }
      else if((m=s.match(/^If (you )(sacrificed) an? (.+?) this way, (.+)$/i))||(m=s.match(/^If an? ()(.+?) (?:was|is) (sacrificed|destroyed) this way, (.+)$/i))){
        const y=!!m[1],v=(y?m[2]:m[3]).toLowerCase()[0]==='s'?'s':'k',w=y?m[3]:m[2],q=lnp(w);
        if(!rec.includes(v)||!q||q.other||q.who!=='A'||/[!:;#,+*&]/.test(q.flt)||!q.flt&&!/^permanent$/i.test(w))return null;
        c=`evn!${v}l.${[...(y?['mine']:[]),...(q.flt?[q.flt]:[])].join('.')}!1`;
        if(y&&q.flt.includes('/'))c=`evn!${v}l.${q.flt.split('/').map(x=>x+'.mine').join('/')}!1`;
        e=m[4];last=c;
      }
      else if(m=s.match(/^If you (?:didn't|don't) put a card into your hand this way, (.+)$/i)){
        if(!rec.includes('t'))return null;
        c='^evn!tk!1';e=m[1];last=c;
      }
      else if(m=s.match(/^If (no|an?|one or more|at least one|two|three|four)(?: or more)? (.*?)(?:cards? )?(?:was|were|is|are) (exiled|discarded|milled) this way, (.+)$/i)||s.match(/^If you (exile|exiled|discard|discarded|mill|milled) (no|an?|one or more|at least one|two|three|four)(?: or more)? (.*?)(?:cards? )?this way, (.+)$/i)){
        const y=/^(?:exile|discard|mill)/i.test(m[1]),n=(y?m[2]:m[1]).toLowerCase(),w=(y?m[3]:m[2]).trim(),v=V[(y?m[1]:m[3]).toLowerCase()];
        if(!rec.includes(v)||y&&v!=='x'&&h.fx.some(z=>/^(?:\?[^:]*:)?[QI],[^,]*,(?!Y)/.test(z)))return null; // "if you discarded": the engine doesn't tell whose card it was
        let F='';if(w){const q=lnp(w+' card');if(!q||q.other||q.who!=='A'||!q.flt||/[!:;#,+*&]/.test(q.flt))return null;F=q.flt.replace(/\.Card\b/g,'')}
        c=`${n==='no'?'^':''}evn!${{x:'xl.',d:'dl.',m:'ml.'}[v]}${F||(v==='m'?'Card':'')}!${N[n]||1}`;e=m[4];last=c;
      }
      else if(m=s.match(/^Otherwise, (.+)$/i)){if(!last)return null;c=last[0]==='^'?last.slice(1):'^'+last;e=m[1];last=null}
      else if(m=s.match(/^For each (.*?cards? (?:exiled|discarded|milled) this way), (.+)$/i)){if(/^(?:its|their|that)\b/i.test(m[2]))return null;e=m[2]+' for each '+m[1]}
      else if(!/\bthis way\b/i.test(s))last=null;
      if(/\b(?:it|its|that|those|them|they|their|his|her)\b/i.test(e.replace(/\bexcess damage dealt to that creature\b|\bthat excess damage\b/i,'').replace(/\bthat many\b/i,'\u0001').replace(/\u0001/,()=>c?'that':'that')))return null;
      const r=leffAll(up(e)+'.');
      if(!r.ok||r.cnd||r.pay||!r.fx.length||r.fx.some(z=>/^\?|^!/.test(z)))return null;
      if(c&&h.pay&&c[0]==='^')return null;
      out.push(...r.fx.map(z=>c?'?>'+c+':'+z:z));
    }
  }finally{LWAY=''}
  return{fx:out,ok:1,cnd:h.cnd||'',...(h.pay?{pay:h.pay}:{})};
}
// EPC (whom "that player" means) belongs to one text and must not leak into the next card
function leff(t){const keep=EPC;try{return leffTop(t)}finally{EPC=keep}}
/* request 320: "you may A. If you do, B. If you don't, C.": epl with yourself as the only player (MODE u: a way to pay or none) */
function lelse(t){
  const m=t.trim().match(/^you may ([^.]+)\.(?: If you do, ([^.]+)\.)? If you don't, ([^.]+)\.?$/i);if(!m||/\btarget\b/i.test(t))return null;
  const own=x=>{
    const out=[];
    for(const y of x.replace(/^(tap ~|sacrifice ~) and it deals (\d+) damage to you$/i,'$1 and ~ deals $2 damage to you').split(/,? and (?=~ deals|you |draw )/)){
      const k=y.match(/^~ deals (\d+) damage to (you|each opponent)$/i),g=/^tap ~$/i.test(y)?'tps':/^sacrifice ~$/i.test(y)?'ss':k?`L@${k[1]}@${/^you$/i.test(k[2])?'Y':'O'}@d`:leplFx(y,{},1);
      if(!g)return null;out.push(g)}
    return out.join('&&')};
  let k,A=(k=m[1].match(/^pay ((?:\{[^}X]+\})+)$/i))&&!/\{[ETQ]\}/.test(k[1])?'pm@'+lcost(k[1]):(k=m[1].match(/^pay (\d+) life$/i))?'lp@'+k[1]:/^(?:sacrifice|discard|return|put) (?!.*(?:~|\banother\b))/i.test(m[1])?leplFx(m[1],{}):null;
  if(!A||/&&|undefined|null/.test(A)||!/^(?:pm|lp|E|Q|k|pl|pa)@/.test(A)||/^Q@9/.test(A))return null;
  const B=m[2]?own(m[2]):'',C=own(m[3]);
  return B==null||!C?null:{fx:[`epl,Y,,u,${A},${B},${C}`],ok:1,pay:'',cnd:''};
}
/* requests 322, 323: "… . It loses flying until end of turn", "it loses all abilities until end of turn (and has base power and
   toughness 0/1)", "~ loses trample", "target creature loses all abilities …" */
function lloss(t){
  let m,s=t.trim().replace(/\.$/,'');
  const keys=x=>{let k='';for(const w of x.split(/,? and |, /)){const y=LK[w.trim()];if(!y||y.length!==1||!'FRTDL12IXMVHd'.includes(y)||w==='shroud')return null;k+=y}return k};
  // the end of the sentence: which keywords, or a SPEC of reshape
  const what=x=>{
    let q=x.match(/^all abilities(?: and has base power and toughness (\d+)\/(\d+))?$/);
    if(q)return{spec:q[1]?`/${q[1]}/${q[2]}/`:'///'};
    const k=keys(x);return k&&{k};
  };
  s=s.replace(/^until end of turn, ([^.]+)$/i,(_,x)=>x+' until end of turn');
  // "target creature you control becomes a blue Dragon Illusion with base power and toughness 4/4, loses all abilities, and gains flying until end of turn"
  if(m=s.match(/^target ([^.,]+?) becomes an? ((?:white|blue|black|red|green)(?: and (?:white|blue|black|red|green))?) ([A-Z]\w+(?: [A-Z]\w+)?)(?: creature)? with base power and toughness (\d+)\/(\d+), loses all abilities, and gains ([a-z ]+) until end of turn$/i)){
    const q=lnp('target '+m[1]),k=lkw(m[6]),C={white:'W',blue:'U',black:'B',red:'R',green:'G'};
    return!q||q.other||!k||/[!:;,@#]/.test(q.flt)?null:{fx:[`tgp,${q.flt||'Creature'},${q.who},shape,${m[3]}/${m[4]}/${m[5]}/${m[2].toLowerCase().split(' and ').map(x=>C[x]).join('')}`,`b,0,0,${k},Z`],ok:1,pay:'',cnd:''};
  }
  if(/^all creatures lose all abilities until end of turn$/i.test(s))return{fx:['lab,A,///'],ok:1,pay:'',cnd:''};
  if(!/ until end of turn$/.test(s)||/["\u2022]|\binstead\b/.test(s))return null;
  s=s.replace(/ until end of turn$/,'');
  if(m=s.match(/^target ([^.]+?) loses (all abilities[^.]*)$/i)){
    const w=what(m[2]),q=lnp('target '+m[1]);
    if(!w||!q||q.other||/[!:;,@#]/.test(q.flt)||!q.ts)return null;
    return{fx:[`tgp,${q.flt||(q.ts==='c'?'Creature':'')},${q.who},shape,${w.spec}`],ok:1,pay:'',cnd:''};
  }
  if(!(m=s.match(/^(?:(.+?)(\.|,? and) )?(~|it|that creature|that permanent) loses ([^.]+)$/i))&&!(m=s.match(/^(~ (?:gets|gains) [^.]+?)( and) ()loses ([^.]+)$/i)))return null;
  const w=what(m[4]),own=m[3]==='~'||m[3]===''; 
  if(!w)return null;
  let L=[],who='S';
  if(m[1]){
    const e=leff(m[1].trim()+(m[2]==='.'?'':/^~ (?:gets|gains) /.test(m[1])&&!/until end of turn$/.test(m[1])?' until end of turn':'')+'.');
    if(!e.ok||e.pay||e.cnd||e.fx.some(x=>/^\?|:/.test(x.replace(/\{[^,]*/,''))))return null;
    L=e.fx;
    if(!own){if((m[1].match(/\btarget\b/gi)||[]).length!==1||!/\btarget (?:[\w-]+ )*(?:creature|permanent|land|artifact)\b/i.test(m[1])||/\btarget [^.]*\b(?:player|opponent)\b(?! controls)/i.test(m[1]))return null;who='Z'}
  }else if(!own)return null;
  return{fx:[...L,w.k?`lkw,${w.k},${who}`:`lab,${who},${w.spec}`],ok:1,pay:'',cnd:''};
}
/* requests 322 to 324: what an ability does to its own permanent or to its player's next turn */
function lself(t){
  const s=t.trim().replace(/\.$/,'');let m;
  if(/^destroy ~$/i.test(s)||/^destroy ~\. it can't be regenerated$/i.test(s))return{fx:['dss'],ok:1,pay:'',cnd:''};
  if(/^you skip your next turn$/i.test(s))return{fx:['skt,Y'],ok:1,pay:'',cnd:''};
  if(/^double ~'s power until end of turn$/i.test(s))return{fx:['dpw,S'],ok:1,pay:'',cnd:''};
  if(m=s.match(/^([^\u2022"]+)(?:\.|,? and) you skip your next turn$/i)){const e=leff(m[1]+'.');return e.ok&&!e.pay&&!e.cnd?{...e,fx:[...e.fx,'skt,Y']}:null}
  return null;
}
// Several targets. "Any number of target players each …" is apl,COUNT,WHO,EFFECT; "Tap up to two target creatures. Put a stun
// counter on each of them.": the sentences after the targets are read as if there were one, and ech repeats them for each target.
const MANYAT={K:2,p:5,P:3,ut:1,t:2,nbl:0,J:0,h:0,ct:5,dbc:2,e:3},MANYN={'any number of':'99','one or two':'2','one, two, or three':'3','up to one or two':'2','x':'x','up to x':'x'};
const MANYRX=/\b(any number of|one or two|one, two, or three|up to (?:one|two|three|four|five|six|seven|eight|ten|x)|two|three|four|five|x) ((?:other )?target )/i;
let MANY=0,STRIVE='';
/* target cards in graveyards: exiled, to the owner's hand, or into, on top of or on the bottom of the library (G,1,FILTER,WHO,COUNT,SINGLE,TO) */
function lgy(s){
  let m,verb,n,what,wth='',from,to='';s=s.trim().replace(/\.$/,'');
  const CNT="(?:(up to )?(one|two|three|four|five|six|seven|x|twice x|any number of) )?(?:other )?target (?:(.+? )??)cards?((?: other than| with)(?: .+?)?)?";
  const FROM="(a|a single|graveyards|an opponent's|your|target player's|your opponents'|that player's|their|defending player's)(?: graveyards?)?";
  let who0='';
  if(m=s.match(new RegExp("^exile "+CNT+" from "+FROM+"$",'i'))){}
  else if(m=s.match(/^target (player|opponent) shuffles (.+?) from their graveyard into their library$/i)){const k=('exile '+m[2]+' from your graveyard').match(new RegExp("^exile "+CNT+" from "+FROM+"$",'i'));if(!k)return null;who0=/opp/i.test(m[1])?'O1':'p1';m=k;to='s'}
  else if(m=s.match(new RegExp("^shuffle "+CNT+" from (your) graveyard into your library$",'i')))to='s';
  else if(m=s.match(new RegExp("^return "+CNT+" from (an opponent's) graveyard to their hand$",'i')))to='h';
  else if(m=s.match(new RegExp("^put "+CNT+" from (your|an opponent's|target player's) graveyard on (?:top|the bottom) of (?:their|your) library(?: in any order)?$",'i')))to=/ on top /i.test(s)?'t':'b';
  else return null;
  const up=!!m[1],w=(m[2]||'').toLowerCase();what=(m[3]||'').trim();wth=(m[4]||'').trim();from=m[5].toLowerCase();
  if(/graveyard/i.test(what+wth))return null;
  n=!w?'1':w==='any number of'?'99':w==='twice x'?'x*2':ln(w);if(!n)return null;
  let F='';if(what||wth){
    if(/^other than a basic land card$/i.test(wth)&&!what)F='nonBasic/nonLand';
    else{const q=lnp(((what?what+' ':'')+'card'+(wth?' '+wth:'')).replace(/^(?:Card )?/i,x=>x));if(!q||q.other||q.who!=='A'||/[!:;,+*]/.test(q.flt||''))return null;
      F=/^permanent$/i.test(what)&&!wth?'perm':(q.flt||'').replace(/\.Card\b/g,'').replace(/^Card$/,'');if(!F)return null}}
  const who=who0?who0[0]:/^an opp|^your opp/.test(from)?'O':from==='your'?'Y':from==='target player\'s'?'p':/^that|^their|^def/.test(from)?'X':'';
  if(/^def/.test(from))return null;
  const single=who0||from==='a single'||(from==='an opponent\'s'||from==='target player\'s')&&n!=='1'?'1':'';
  const k=up?n==='1'?'u':n:n==='1'?'':n==='x'||n==='99'||n==='x*2'?n:'='+n;
  if(to==='t'&&who==='Y')return`h,${n},${F},t`; // the older form for your own cards
  return['G,1',F,who,k,single,to].join(',').replace(/,+$/,'');
}
/* "return up to three target creature cards with total mana value 3 or less from your graveyard to the battlefield": a limit for all of them together */
function lgyLim(s){
  const m=s.trim().replace(/\.$/,'').match(/^return (up to |)(two|three|four|five|six|x|any number of) target (?:(.+?) )?cards with (?:total (mana value|power) (\d+|x) or less|different (names|mana values)) from your graveyard to (the battlefield|your hand)$/i);if(!m)return null;
  let F='';if(m[3]){const q=lnp(m[3]+' card');if(!q||q.other||q.who!=='A'||!q.flt||/[!:;,+*]/.test(q.flt))return null;F=/^permanent$/i.test(m[3])?'perm':q.flt.replace(/\.Card\b/g,'')}
  const w=m[2].toLowerCase(),n=/^any/.test(w)?'99':ln(w),lim=m[4]?(/^m/i.test(m[4])?'mv':'pw')+m[5].toLowerCase():/^n/i.test(m[6])?'dn':'dv';
  if(/hand/i.test(m[7]))return`h,${n},${F},h,,,${lim}`;
  return F?`J,${n},Y,${F},,,,,,,,${lim}`:null;
}
/* "Exile target card from a graveyard. If it was a creature card, …": what follows looks at the exiled cards */
function lgraves(t){
  if(!/^(?:you may )?exile .*\bgraveyards?\b/i.test(t.trim())||/["\u201c\u27e6\u2022]|\binstead\b|\bwould\b|\bchoose one\b/i.test(t))return null;
  const S=t.trim().replace(/\.$/,'').split(/\. /);let first=S.shift(),m;
  if(m=first.match(/^(.+? graveyards?),? (?:and|then|, then) (.+)$/i)){first=m[1].replace(/,$/,'');S.unshift(m[2])}
  let may=0;first=first.replace(/^you may /i,()=>(may=1,''));let g=lgy(first);if(!g||!/^G,1/.test(g)||g.split(',')[6])return null;
  if(may){const a=g.split(',');while(a.length<5)a.push('');if(a[4]==='')a[4]='u';g=a.join(',')}
  // COUNT stands behind op,1,FILTER,WHO
  const one=(k=>!k||k==='u')(g.split(',')[4]||''),out=[g];let last=null;const keep=LWAY;LWAY='x';
  try{
    for(let s of S){
      s=s.replace(/^then,? /i,'').replace(/^(.+?) (if (?:at least one|one or more|an?) .+? cards? (?:was|were) exiled this way)$/i,(w,x,y)=>y+', '+x[0].toLowerCase()+x.slice(1));let c='',e=s,q;
      if(one&&(m=s.match(/^if (?:it|that card|the exiled card)(?: was|'s| is) an? (.+?) card, (.+)$/i))||(m=s.match(/^if (?:an?|at least one|one or more) (.+?) cards? (?:was|were) (?:exiled|put into exile) this way, (.+)$/i))){
        q=lnp(m[1]+' card');if(!q||q.other||q.who!=='A'||!q.flt&&!/^permanent$/i.test(m[1])||/[!:;#,+*&]/.test(q.flt))return null;
        c='evn!xl.'+(/^permanent$/i.test(m[1])?'perm':q.flt.replace(/\.Card\b/g,''))+'!1';e=m[2];last=c}
      else if(m=s.match(/^if (?:you do|you exiled a card this way|a card (?:was exiled|is put into exile|was put into exile) this way), (.+)$/i)){c='evn!xl.!1';e=m[1];last=c}
      else if(m=s.match(/^otherwise, (.+)$/i)){if(!last)return null;c='^'+last;e=m[1];last=null}
      else if(m=s.match(/^for each (.*?cards? exiled this way), (.+)$/i)){if(/^(?:its|their|that)\b|\bit\b/i.test(m[2]))return null;e=m[2]+' for each '+m[1];last=null}
      else last=null;
      let r=null;
      if(one&&(m=e.match(/^(?:that player|its owner) loses (\d+) life$/i)))r=[`L,${m[1]},Z`];
      else if(one&&(m=e.match(/^its owner (creates .+)$/i))){const y=leffAll(m[1].replace(/^creates/i,'Create')+'.');if(y.ok&&!y.cnd&&!y.pay&&y.fx.length===1&&/^O,.*,Y$/.test(y.fx[0]))r=[y.fx[0].replace(/,Y$/,',Z')]}
      else if(one&&(m=e.match(/^(?:you )?gain life equal to (?:its|that card's|the exiled card's) (toughness|power|mana value)$/i)))r=[`H,${{toughness:'Tt',power:'Tp','mana value':'Tm'}[m[1].toLowerCase()]}`];
      else if(one&&(m=e.match(/^create X (.+? tokens?(?: with .+?)?), where X is (?:the exiled|that) card's (toughness|power|mana value)$/i))){const y=leffAll('Create X '+m[1]+'.');if(y.ok&&!y.cnd&&!y.pay&&y.fx.length===1&&/^O,x,/.test(y.fx[0]))r=[y.fx[0].replace(/^O,x,/,`O,${{toughness:'Tt',power:'Tp','mana value':'Tm'}[m[2].toLowerCase()]},`)]}
      else if(!/\b(?:its|that|those|them|they|their|his|her)\b|\bit\b(?!s)/i.test(e.replace(/\bexiled this way\b/ig,''))){const y=leffAll(upper(e)+'.');if(y.ok&&!y.cnd&&!y.pay&&y.fx.length&&!y.fx.some(z=>/^\?|^!/.test(z)))r=y.fx}
      if(!r)return null;
      out.push(...r.map(z=>c?'?>'+c+':'+z:z));
    }
  }finally{LWAY=keep}
  return{fx:out,ok:1,cnd:''};
}
function lmany(t){
  if(MANY||!/\btarget\b/i.test(t)||/["\u27e6\u2022]|\btarget (?:[\w-]+ ){0,3}(?:spells?|abilit(?:y|ies))\b/i.test(t))return null;
  MANY=1;try{return lmany0(t.trim().replace(/\.?$/,'.'))}finally{MANY=0}
}
const lone=x=>{const r=leff(x);return r.ok&&!r.pay&&!r.cnd&&r.fx.length&&!r.fx.some(y=>/^!*\?|^[^,]*:/.test(y))?r.fx:null};
const upper=x=>x.replace(/^\w/,y=>y.toUpperCase());
function lseats(t){
  let m,n,w,e;
  if(m=t.match(/^(any number of|up to two|up to three|one or two) target (players|opponents) each (.+)\.$/i)){
    n=m[1];w=m[2];e=m[3].replace(/^(\w+)/,(x,v)=>/^(mill|draw|discard|lose|gain|sacrifice)$/i.test(v)?v+'s':'\u0000');
    if(e.includes('\u0000')||/\. /.test(e))return null;
    const r=lone('Target player '+e+'.');
    if(r?.length!==1||!/^(?:I|D|Q|L|H|E),/.test(r[0])||!r[0].split(',').includes('T'))return null;
    e=r[0];
  }else if(m=t.match(/^exile (any number of) target (players|opponents)' graveyards\.$/i)){n=m[1];w=m[2];e='G,P'}
  else return null;
  return[`apl,${MANYN[n.toLowerCase()]||ln(n.replace(/^up to /i,''))},${/^o/i.test(w)?'O':'A'},${e}`];
}
function lmany0(t){
  {const m=t.match(/^(exile|return|destroy) (target|enchanted) creature and all Auras attached to (?:it|that creature)( to their owners' hands)?\.$/i);
    if(m&&/^r/i.test(m[1])===!!m[3]){const k={e:'x',r:'h',d:'d'}[m[1][0].toLowerCase()];return{fx:[/^t/i.test(m[2])?`K,c,${k},1,,,,A`:`enx,${k},A`],ok:1,cnd:''}}}
  t=t.replace(/^choose (.+? target [^.]+?)\. (?=(?:until end of turn, )?(?:each of (?:those|them)|those|they|put|double|for each|untap|tap|goad)\b)/i,(w,x)=>`\u0001${x}. `);
  // "choose two target creatures. Tap those creatures": tap two target creatures
  t=t.replace(/\u0001([^.]+)\. (tap|untap|destroy|exile|goad) (?:those (?:creatures|permanents|lands|artifacts)|them)(?=\.)/i,(w,x,v)=>v+' '+x[0].toLowerCase()+x.slice(1));
  const S=t.replace(/\.$/,'').split(/\. /);
  for(let k=0;k<S.length;k++){
    const head=k?lone(upper(S.slice(0,k).join('. '))+'.'):[];if(!head)return null;
    const seats=lseats(S[k]+'.');
    if(seats){const rest=k+1<S.length?/\b(?:they|those players|that player)\b/i.test(S[k+1])?null:lone(S.slice(k+1).join('. ')+'.'):[];return rest&&{fx:[...head,...seats,...rest],ok:1,cnd:''}}
    let q=S[k].match(MANYRX);if(!q)continue;
    const w=q[1].toLowerCase(),n=w==='any number of'&&STRIVE?'kk+1':MANYN[w]||String(ln(w.replace(/^up to /,''))||'');if(!n||n==='1')return null;
    let one=S[k].replace(MANYRX,(x,a,b)=>'up to three '+b),tail='';
    // "distribute three counters among … target creatures, then double …"
    const th=one.match(/^(.+?), then (.+)$/i);if(th&&/\b(?:them|those)\b/i.test(th[2])){one=th[1];tail=upper(th[2])}
    const aur=/ and all Auras attached to them\b/i.test(one);if(aur)one=one.replace(/ and all Auras attached to them\b/i,'');
    const after=[tail,...S.slice(k+1)].filter(Boolean),noun=(one.match(/target (?:[\w-]+ )*?(creature|permanent|land|artifact|enchantment)s?\b/i)||[])[1]?.toLowerCase();
    if(!noun&&after.length)return null;
    let base;
    if(one[0]==='\u0001'){ // "choose two target creatures": the effect itself comes from the sentences behind it
      if(!after.length)return null;
      const bad=/\b(?:stun|can't|don't|doesn't|-\d|damage|goad)\b|^tap\b/i.test(after.join('. '));
      const f=lone(upper(one.slice(1))+(bad?' each get -1/-0 until end of turn.':' each get +1/+0 until end of turn.'));
      if(f?.length!==1||f[0].split(',')[0]!=='p')return null;
      base=f.map(x=>x.replace(/^p,(-?)\d,/,'p,$10,'));
    }else base=lone(upper(one)+'.')||/^distribute /i.test(one)&&lone(upper(one).replace(/up to three (?=(?:other )?target)/i,'any number of ')+'.');
    if(base?.length!==1)return null;
    const a=base[0].split(','),op=a[0].replace(/^!+/,''),at=MANYAT[op];
    if(at==null)return null;
    if(op==='P'&&a[5]==='d'){if(n!=='99')a[4]=n==='x'?'x':String(Math.min(+n,+(a[1])||+n))}
    else if(a[at+1]!=='3')return null;else a[at+1]=n;
    if(aur){if(op!=='K'||a.length>7&&a[7])return null;while(a.length<7)a.push('');a[7]='A'}
    if(op==='P'&&a[2]==='T'&&!a[6]&&!/ you control\b/i.test(one)){while(a.length<6)a.push('');a[6]='A'}
    const fx=[a.join(',')];
    if(!after.length)return{fx:[...head,...fx],ok:1,cnd:''};
    const r=lthose(after,noun,op);
    return r&&{fx:[...head,...fx,...r],ok:1,cnd:''};
  }
  return null;
}
// what happens to each of the targets, in the order of the sentences
function lthose(S,noun,op){
  const N=`(?:those (?:other )?(?:creatures|permanents|lands|artifacts|cards)|them)`,out=[];
  for(let s of S){
    const s0=s;s=s.replace(/^then /i,'');
    if(!/\b(?:they|them|those)\b/i.test(s)){const r=lseats(s+'.')||(/\b(?:it|its|that)\b/i.test(s)?null:lone(upper(s)+'.'));if(!r)return null;out.push(...r);continue}
    let u='',lead='';if(/^until end of turn, /i.test(s)){s=s.replace(/^until end of turn, /i,'');u=' until end of turn'}
    s=s.replace(new RegExp(`^for each of ${N}, `,'i'),'').replace(new RegExp(`\\beach of ${N}`,'i'),'it').replace(new RegExp(`\\b(?:those (?:creatures|permanents|lands|artifacts)|they)(?: each)? (gain|get|have|deal|become|can't|don't)\\b`,'i'),(w,v)=>'it '+(/n't/.test(v)?v.replace("don't","doesn't"):v==='have'?'has':v+'s'))
      .replace(new RegExp(`\\b${N}(?=$| at | until | under | to )`,'i'),'it').replace(/\btheir (controller|owner)s?'?s? /i,"its $1's ").replace(/untap steps\b/i,'untap step');
    if(/\b(?:they|them|those|their)\b/i.test(s))return null;
    s=upper(s+u);
    // the bases give the reader one object to refer to
    if(/^it can't block this turn$/i.test(s)){out.push('ech,nbl,1');continue}
    const dm=s.match(/^~ deals (\d+) damage to it$/i);if(dm){out.push(`ech,K,caepl,#${dm[1]},1`);continue}
    if(/^double the number of \+1\/\+1 counters on it$/i.test(s)){out.push('ech,dbc,Z');continue}
    let r=null;
    for(const[b,f]of[['Tap target '+noun+'.','t'],['Target creature gets +1/+1 until end of turn.','p'],['Untap target '+noun+'.','ut']]){
      const B=lone(b),R=B&&lone(b+' '+s+'.');
      if(R&&R.length>B.length&&B.every((x,k)=>x===R[k])){const T=R.slice(B.length);if(T.every(x=>/,[ZI](?:,|$)/.test(x)&&!/@/.test(x))){r=T.map(x=>x.replace(/,I(?=,|$)/,',Z'));break}}
      if(f==='t'&&R?.length===1&&R[0]==='fz'||f==='t'&&R?.length===1&&/^fz,/.test(R[0])){r=['fz,n'];break}
    }
    if(!r)return null;
    out.push(...r.map(x=>'ech,'+x));
  }
  return out;
}
// "EFFECT. When you do, …" (requests 336 and 337): the second part is a trigger of its own (wyd). Its first field says what must
// have happened: m cards were milled, b ~ is there to get the counter, x ~ itself was sacrificed or exiled, empty: always.
// "You may blight 1." or "You may pay {2}. If you don't, blight 2.": the cost alone, or with what happens to those who don't pay
function lmayKey(t){
  const m=t.match(/^you may (blight \d+|collect evidence \d+|forage|pay (?:\{[0-9WUBRGC]\})+)\.(?: If you don't, ([^.]+)\.)?$/i),c=m&&(m[2]||!/^pay/i.test(m[1]))&&lpay(m[1]);if(!c)return null;
  const R=m[2]?/\b(?:it|that|they)\b/i.test(m[2])?null:lone(upper(m[2])+'.'):[];
  return R&&{fx:['?~'+c+':nop,'+(m[2]?'n':'k'),...R.map(x=>'?>^did:'+x)],ok:1,cnd:''};
}
function lwyd(t){
  const m=t.match(/^([\s\S]+?\.) When you do, ([\s\S]+)$/);if(!m||/\bWhen you do\b|["\u2022]/.test(m[1]+m[2]))return null;
  const may=/^you may /i.test(m[1]),first=m[1].replace(/^you may /i,'').replace(/^\w/,x=>x.toUpperCase()),own=/^(?:Sacrifice|Exile) (?:it|~)\.$/.test(first);
  if(/ may /.test(first)||/^(?:Pay|Discard|Tap|Remove|Reveal|Collect|Blight|Forage|Exert) /.test(first)||/^Sacrifice /.test(first)&&!own)return null;
  let L=leff(first);if(!L.ok||L.pay||L.cnd||!L.fx.length)return null;
  const last=L.fx[L.fx.length-1],mode=/^!*I,[^,]*,Y/.test(last)?'m':/^P,[^,]*,S(,|$)/.test(last)?'b':/^(?:ss|xs)$/.test(last)?'x':/^O,|^die,/.test(last)&&!/,(?:T|O|A|X)\b/.test(last)?'':null;
  if(mode==null||L.fx.some(x=>/^!/.test(x)))return null;
  let s=m[2].replace(/\bthe amassed\b/,'the amassed');
  if(/\b(?:that (?!many|much|player)|those|this way|copied)\b/i.test(s))return null;
  if(/\bits?\b/i.test(s)&&mode!=='x'&&mode!=='b'&&/^its?\b/i.test(s))return null;
  if(/^attach\b/i.test(s)||may&&/^Sac/.test(first))return null;
  if(mode==='x'||mode==='b')s=s.replace(/^it (deals|gains|gets|fights)\b/i,'~ $1');
  const R=leff(s.replace(/^\w/,x=>x.toUpperCase()));
  if(!R.ok||R.pay||!R.fx.length||R.fx.some(x=>/^!|^\?,|@|\u00a7|^[^,{]*:/.test(x))||/,/.test(R.cnd||''))return null;
  return{fx:[...L.fx,'wyd,'+mode+','+R.fx.map(x=>(R.cnd||'')+':'+x.replace(/,/g,'@')).join()],ok:1,cnd:'',pay:may?'~|':undefined};
}
// "A. If ~ was kicked, B" for a spell (request 341): "instead B" replaces A, "that creature also gains …" goes on with A's target
function lkick(t){
  t=t.replace(/(^|\. )(?:Then )?([^.]+?) unless ~ was kicked\./,(w,a,b)=>a+'If ~ wasn\'t kicked, '+b[0].toLowerCase()+b.slice(1)+'.').replace(/(^|\. )(?:Also )?([^.]+?) if ~ was kicked\./,(w,a,b)=>a+'If ~ was kicked, '+b[0].toLowerCase()+b.slice(1)+'.');
  const m=t.match(/^([\s\S]+?\.) If ~ (was|wasn't) kicked, (instead )?([^.]+?)( instead)?\.$/);if(!m||/\bwas kicked\b/.test(m[1]+m[4]))return null;
  const A=lone(m[1]);if(!A||A.some(x=>x[0]==='!'))return null;
  const yes=m[2]==='was'?'?kik:':'?^kik:',no=m[2]==='was'?'?^kik:':'?kik:';
  if(/\b(?:another|other|any number of|up to \w+) (?:other )?target\b/i.test(m[4]))return null;
  let b=m[4].replace(/\b(that creature|those creatures|it) also\b/,'$1').replace(/^it deals\b/,'~ deals');
  if(m[3]||m[5]){
    const aim=m[1].match(/\btarget (?:creature|spell|permanent)\b(?: you control| you don't control| an opponent controls)?(?= (?:gets|gains|phases|can't|unless)\b|\.)/i);
    if(aim&&!/\. /.test(m[1]))b=b.replace(/\bthat (?:creature|spell|permanent)\b/,aim[0].toLowerCase());
    if(/\b(?:that|those|them|this way|it)\b/i.test(b))return null;
    const B=lone(upper(b)+'.');
    return B&&!B.some(x=>x[0]==='!')?{fx:[...A.map(x=>no+x),...B.map(x=>yes+x)],ok:1,cnd:''}:null;
  }
  let B=/\b(?:that|those|its?|them)\b/i.test(b)?null:lone(upper(b)+'.');
  if(!B){const w=lone(m[1]+' '+upper(b)+'.');B=w&&w.length>A.length&&A.every((x,j)=>x===w[j])?w.slice(A.length):null}
  if(B&&/\btarget\b/i.test(m[1])&&/\bthat (?:creature|permanent|spell)'s controller\b/.test(b))B=B.map(x=>x.replace(/^((?:L|D|Q|H),[^,]*,)X(?=,|$)/,'$1Z'));
  return B&&!B.some(x=>x[0]==='!')?{fx:[...A,...B.map(x=>yes+x)],ok:1,cnd:''}:null;
}
// "A target. If it was tapped, B" (requests 342 and 343): condition tw!FILTER, what the target was before A happened.
// "… deals 2 damage to target creature. If that creature is green, it deals 6 damage instead": an amount tw!FILTER!6!2.
// "you may A. If you do, B" where A is no cost but something that happens (request 346): both parts wait for the same yes.
// With a target, B only happens if there was one (tw!perm).
function lmayDo(t){
  const m=t.match(/^you may ([^.]+)\. If you do, ([^]+)$/i);if(!m||/"/.test(t))return null;
  const a=m[1].replace(/^have (?:it|~) deal\b/,'~ deals'),aims=(a.match(/\btarget\b/g)||[]).length;
  if(!(aims===1&&/^(?:return another target [^,]+ you control to its owner's hand|~ deals \d+ damage to target creature|destroy target [^,]+|gain control of target [^,]+|put target [^,]+ card from your graveyard on top of your library)$/.test(a)||
    !aims&&/^(?:transform it|transform ~|draw cards equal to its power|draw a card for each [^,]+)$/.test(a)))return null;
  const A=lone(upper(a)+'.');if(!A||A.some(x=>/^[!?]/.test(x)))return null;
  const b=upper(m[2]);if(/\btarget\b/.test(b)&&aims||/\b(?:that many|this way)\b/.test(b))return null;
  let B=/\b(?:that (?:creature|permanent|card|artifact|land)|its?)\b/i.test(b)?null:lone(b);
  if(!B&&aims){const w=lone(upper(a)+'. '+b);B=w&&w.length>A.length&&A.every((x,j)=>x===w[j])?w.slice(A.length):null}
  if(!B||B.some(x=>/^[!?]/.test(x)))return null;
  return{fx:[...A,...B.map(x=>aims?'?>tw!perm:'+x.replace(/,t([ptm])(?=,|$)/g,',T$1')/* its value, not that of ~ that entered */:x)],ok:1,cnd:'',pay:'~|'};
}
const TWNOUN='creature|permanent|artifact|enchantment|land|card|spell|Equipment|planeswalker|Aura|Vehicle';
function twFilter(subj,pred,A){
  const own=subj.replace(/^(?:that|the) /,'').replace(/'s .*$/,''),noun=RegExp('^(?:'+TWNOUN+')$').test(own)?own.toLowerCase():
    /\btarget creature\b(?! or| card)/.test(A)?'creature':'permanent';
  // "that land" of the trigger isn't the target
  if(!/^its?\b/.test(subj)&&!/^(?:permanent|card)$/.test(noun)&&!RegExp('\\btarget\\b[^.]*\\b'+noun,'i').test(A))return null;
  const val=subj.match(/^(?:its|.*'s) (mana value|power|toughness)$/);
  let m,s=null;
  if(val)s=(m=pred.match(/^(?:is|was) (\d+(?: or (?:less|greater))?)$/))&&`${noun} with ${val[1]} ${m[1]}`;
  else if(m=pred.match(/^(?:has|had) ((?:power|toughness|mana value) \d+(?: or (?:less|greater))?|a \+1\/\+1 counter on it|[a-z ]+)$/)){
    if(!/\d/.test(m[1])&&!LK[m[1]])return m[1]==='toxic'?'tox':null;
    s=`${noun} with ${m[1]}`;
  }else if(m=pred.match(/^(?:is|was) (?:a |an )?(.+)$/)){
    const w=m[1];
    if(/\b(?:another|other|both|neither|you|your|or if)\b/.test(w))return null;
    if(w==='token')return'token';
    if(/^dealt damage this turn$/.test(w))s=noun+' that was dealt damage this turn';
    else if(/^(?:tapped|untapped|attacking|blocking)$/.test(w))s=w+' creature';
    else if(/^(?:non)?(?:white|blue|black|red|green|colorless|multicolored)(?: or (?:white|blue|black|red|green))*$/.test(w)||/^(?:nonbasic|legendary)$/.test(w))s=w+' '+noun;
    else if(noun==='spell'&&/^legendary spell$/.test(w))s='legendary permanent';
    else if(/^[A-Z]\w+(?: or [A-Z]\w+)*(?: card)?$/.test(w)||/^(?:legendary |basic |nonbasic |nonland |noncreature )?(?:creature|artifact|enchantment|land|planeswalker)(?: card)?$/.test(w))s=w;
  }
  const q=s&&lnp(s);
  return q&&q.who==='A'&&!q.other&&q.flt&&/^[\w.\/]+$/.test(q.flt)?q.flt:null;
}
function lwas(t){
  t=t.trim();
  let m=t.match(/^([\s\S]+?\.) (?:Then )?[Ii]f (you controlled (?:that \w+|it)|(?:that|the) (?:[A-Za-z]+)(?:'s (?:mana value|power|toughness))?|its (?:mana value|power|toughness)|it) ?((?:is|was|has|had) [^,]+)?, ([^.]+\.)(?: Otherwise, ([^.]+\.))?$/);
  if(!m||(m[1].match(/\btargets?\b/g)||[]).length!==1||/\b(?:two|three|X|any number of|one or more) (?:other )?target|\bIf\b|\btarget (?:player|opponent)\b/.test(m[1]))return null;
  const you=/^you /.test(m[2]);if(you!==!m[3])return null;
  const F=you?'mine':twFilter(m[2],m[3],m[1]);if(!F)return null;
  const A=lone(m[1]);if(!A||A.some(x=>/^!|^wyd|^G,/.test(x)))return null;
  // "Then if that creature has power 4 or greater" looks at it after the change
  const now=/^(?:is|has)\b/.test(m[3]||'')&&/^(?:P|p|b|ut|t|at|dbc)(?:,|$)/.test(A[0]),yes=(now?'tgf!':'tw!')+F,no=now?'^tgf!'+F:`tw!${F}!n`;
  const more=(b,cnd)=>{
    b=b.replace(/^(~|it|that creature) also /,'$1 ');
    if(/\btarget\b|\byou may\b/i.test(b))return null;
    let B=/\b(?:that|those|its?|them|they|their)\b/i.test(b)?null:lone(upper(b));
    if(!B){const w=lone(m[1]+' '+upper(b));B=w&&w.length>A.length&&A.every((x,j)=>x===w[j])?w.slice(A.length):null}
    return B&&!B.some(x=>x[0]==='!'||/^\?/.test(x))?B.map(x=>`?>${cnd}:${x.replace(/^((?:P|ct|b|us)\b.*),I(?=,|$)/,'$1,Z').replace(/,t([ptm])(?=,|$)/g,',T$1')}`):null};
  if(/\binstead\b/.test(m[4])){
    if(m[5]||A.length!==1)return null;
    let k,b=m[4].replace(/^instead /,'').replace(/ instead\.$/,'.'),x=A[0];
    if((k=b.match(/^(?:it|that creature) gets \+(\d+)\/\+(\d+) until end of turn\.$/))&&/^p,\d+,\d+,/.test(x)&&now)
      return{fx:[x.replace(/^p,(\d+),(\d+)/,(w,n,o)=>`p,tw!${F}!${k[1]}!${n},tw!${F}!${k[2]}!${o}`)],ok:1,cnd:''};
    if((k=b.match(/^(?:~|it) deals (\d+) damage(?: to (?:it|that (?:creature|permanent|planeswalker)))?\.$/))&&/^K,[^,]*,#\d+(?=,|$)/.test(x))
      return{fx:[x.replace(/#(\d+)/,(w,n)=>`#tw!${F}!${k[1]}!${n}`)],ok:1,cnd:''};
    if((k=b.match(/^put (two|three|four) \+1\/\+1 counters on (?:it|that creature)\.$/))&&/^P,\d+,T(?=,|$)/.test(x))
      return{fx:[x.replace(/^P,(\d+)/,(w,n)=>`P,tw!${F}!${{two:2,three:3,four:4}[k[1]]}!${n}`)],ok:1,cnd:''};
    return null;
  }
  const B=more(m[4],yes),C=m[5]?more(m[5],no):[];
  return B&&C?{fx:[...A,...B,...C],ok:1,cnd:''}:null;
}
function leffTop(t){
  {const w=/\. (?:Then )?[Ii]f (?:you controlled|that |the |it )/.test(t)&&/\btarget\b/.test(t)&&lwas(t)||/ If its /.test(t)&&/\btarget\b/.test(t)&&lwas(t);if(w)return w}
  {const w=/ When you do, /.test(t)&&lwyd(t);if(w)return w}
  {const w=/\b(?:any number of|one or more)\b/i.test(t)&&!/\btarget\b[^.]*any number/i.test(t)&&lany(t);if(w)return w}
  {const w=/^you may (?:blight|collect|forage|pay )/i.test(t)&&lmayKey(t);if(w)return w}
  if(/ loses? .*until end of turn|^until end of turn, .* loses /i.test(t)){const w=lloss(t);if(w)return w}
  if(/~|skip your next turn/i.test(t)){const w=lself(t);if(w)return w}
  {const w=/^you may /i.test(t)&&/\. If you do, /.test(t)&&lmayDo(t);if(w)return w}
  {const w=lelse(t);if(w)return w}
  {const w=lmoreAll(t);if(w)return w}
  const r=leffAll(t);
  // "Creatures target player controls can't block this turn. ~ deals 1 damage to each white creature that player controls.":
  // the player is the target of the first effect, not the player of an event
  if(r.ok&&/\btarget player controls\b/i.test(t)&&/^apc,/.test(r.fx[0]||''))r.fx=r.fx.map((f,k)=>{const m=k&&f.match(/^W,c,(#\w+),X,([^,]*)$/);return m?`apc,${m[1]},${m[2]},U`:f});
  if(r.ok)return r;
  const e=lbec(t);if(e)return e;
  const th=lthen(t)||lway(t);if(th)return th;
  {const m=t.match(/^(Tap all .+? target (?:player|opponent) controls)\. (?:Those creatures|Those permanents|They) don't untap during (?:that player's|their controller's) next untap step\.?$/i),b=m&&lboard(m[1]);if(b)return{fx:[b[0].replace('apc,t,','apc,t+z,')],ok:1,cnd:''}}
  const joined=t.replace(/(\bbecomes? [^.]+)\. (?:It's|They're) (still (?:a (?:[A-Z]\w+ )?land|lands))\./,(w,x,y)=>x+' that '+(/^still lands/.test(y)?'are ':'is ')+y+'.');
  if(joined!==t){const j=leff(joined);if(j.ok)return j}
  // "you may have target land become …", "you may put counters on target land. If you do, that land becomes …"
  if(/^you may (?:have|put) /i.test(t)&&/\bbecomes? /.test(t)){
    const b=lbec(t.replace(/^you may (?:have (.+?) become )?/i,(w,x)=>x?x+' becomes ':'').replace(/\. If you do, (that|it)\b/,(w,y)=>'. '+y[0].toUpperCase()+y.slice(1)).replace(/^./,x=>x.toUpperCase()));
    if(b)return{...b,pay:'~|'};
  }
  if(r.fx?.length===1&&r.fx[0].startsWith('?,')&&(r.cnd||r.pay)){
    const x=r.fx[0].slice(2).replace(/\u201a/g,',').replace(/^have (.+?) become /,'$1 becomes ').replace(/\. If you do, (that|it)\b/,(w,y)=>'. '+y[0].toUpperCase()+y.slice(1)).replace(/^./,x=>x.toUpperCase()),b=lbec(x);
    if(b)return{...b,cnd:r.cnd,pay:r.pay};
  }
  {const w=/ kicked\b/.test(t)&&lkick(t);if(w)return w}
  {const w=lgraves(t);if(w)return w}
  {const w=lmany(t);if(w)return w}
  if(r.fx?.length===1&&r.fx[0].startsWith('?,')&&(r.cnd||r.pay)){const w=lmany(upper(r.fx[0].slice(2).replace(/\u201a/g,',')));if(w)return{...w,cnd:r.cnd,pay:r.pay}}
  return r;
}
function leffAll(t){
  LPHASE=/can't phase in\b/i.test(t)?1:0;
  if(/until your next turn|\bdetains? /i.test(t)&&!/["\u27e6\u2022]/.test(t)){const r=lnext(t);if(r)return r}
  if(/beginning of (?:your next (?:upkeep|main phase)|the next end step), | if it's (?:white|blue|black|red|green)\./.test(t)){const r=llater(t);if(r)return r}
  t=t.replace(/(^|\. )Choose an opponent\. You and that player each /g,'$1You and a chosen opponent each ').replace(/(^|\. )Choose an opponent\. That player /g,'$1A chosen opponent ').replace(/, then choose an opponent\. That player /g,'. A chosen opponent ');
  if(/\broll (?:a|an|two|three|four|x) (?:d\d|\S+-sided)/i.test(t)){const r=lroll(t);if(r)return{fx:r.fx,ok:1,cnd:'',pay:r.pay||undefined}}
  /* request 217: "E if C." and "E if C. Otherwise, E2." / "If C, E. Otherwise, E2.": decided once while it resolves */{
    let q,c,e1,e2='',lead='';const PRO=/^(?:it|its|that|those|they|their|he|she|his|her|any|there's a|the)\b(?!(?:'s| is) (?:not )?your turn)/i,s0=t.trim();
    if(!/["⟦•]|\binstead\b|\bwould\b/.test(s0)){
      if(q=s0.match(/^((?:[^.]+\. )?)([^.]+?) if ([^.,]+)\.?(?: Otherwise, ([^.]+)\.?)?$/i)){if(!/^(?:if|when|whenever|at|unless|choose|you may)\b|, (?:when|if|then) |\b(?:unless|as though)\b| if /i.test(q[2]))[lead,e1,c,e2]=[q[1],q[2],q[3],q[4]||'']}
      else if((q=s0.match(/^((?:[^.]+\. )?)If ([^.,]+), ([^.]+)\. Otherwise, ([^.]+)\.?$/i))&&!/^you may\b/i.test(q[3]))[lead,c,e1,e2]=[q[1],q[2],q[3],q[4]];
    }
    if(c&&(!PRO.test(c)||/^that player (?:has|is)\b/i.test(c))&&!/^you (?:do|don't)$/i.test(c)){
      const k=lasl(c);if(k&&!/&|^o1/.test(k)){
        const R=x=>{const r=leff(x.replace(/^\w/,y=>y.toUpperCase()).replace(/\.?\s*$/,'.'));return r.ok&&!r.pay&&!r.cnd&&r.fx.length&&!r.fx.some(y=>/^\?|^!*M,|^[^,]*:/.test(y)&&!/^!*(?:O|N|A|B|b),/.test(y))?r.fx:null};
        const refers=/\b(?:it|its|that|they|their|them|those)\b/i,L=lead?R(lead):[];
        /* "it", "that creature": read together with the sentence before, the parts after it count */
        const W=x=>{if(!lead||!refers.test(x))return R(x.replace(/^then /i,''));const w=leff(lead+x.replace(/^then /i,'').replace(/^\w/,y=>y.toUpperCase()).replace(/\.?\s*$/,'.'));return w.ok&&!w.pay&&!w.cnd&&w.fx.length>L.length&&L.every((y,n)=>y===w.fx[n])?w.fx.slice(L.length):null};
        const a=L&&W(e1),b=e2?L&&!/^(?:it|that|they|those)\b/i.test(e2)&&W(e2):[],H=a&&b&&a.length+b.length>1?'>#':'>';
        const tgt=/\btarget (?:creature|permanent|artifact|enchantment|land|nonland|planeswalker)/i.test(lead);
        /* "then that player …" after a target permanent: its controller */if(a&&tgt&&/^(?:then )?that player\b/i.test(e1))a.forEach((x,n)=>{a[n]=x.replace(/^((?:L|D|Q|H),[^,]*,)X(?=,|$)/,'$1Z')});
        if(L&&a&&b)return{fx:[...L,...a.map(x=>`?${H}${k}:`+x),...b.map(x=>`?>^#${k}:`+x)].map(x=>x.replace(/>\^#\^/,'>#').replace(/>#\^/,'>^#')),ok:1,cnd:'',pay:undefined}}}}
  /* request 98: "Exile target X. Return it to the battlefield under its owner's control at the beginning of the next end step" is one instruction for the engine (K …,E, read in lplay) */
  t=t.replace(/\b(exile (?:up to one )?(?:another |other )?target [^.]+?)\. (?:if you do, )?return (?:it|that card|that permanent|the exiled card) to the battlefield under (?:its|their) owner's control at the beginning of the next end step/gi,'$1 blinkedtonextend');
  /* "create a number of 1/1 … tokens equal to …" = "create X 1/1 … tokens, where X is …" */t=t.trim().replace(/^create a number of (.+? tokens?) equal to (.+?)\.?$/i,'Create X $1, where X is $2.');
  t=t.trim().replace(/^([^.]+?) and you (scry|surveil) (one|two|three|\d+)\.?$/i,(_,x,k,n)=>x+'. '+k[0].toUpperCase()+k.slice(1)+' '+n+'.');/* only your creatures attack on your turn: "other attacking creatures get" is "other attacking creatures you control get" */t=t.replace(/^(?:Each other attacking creature gets|Other attacking creatures get)\b/i,'Other attacking creatures you control get').replace(/^(?:Each other attacking creature gains|Other attacking creatures gain)\b/i,'Other attacking creatures you control gain');t=t.replace(/^((?:Other )?(?:attacking |blocking )creatures you control) gain ([a-z ,]+?) until end of turn(\.?)$/i,'$1 get +0/+0 and gain $2 until end of turn$3');/* "Create … tokens. Those tokens gain haste until end of turn.": the tokens get haste (it only matters while they are new) */t=t.replace(/\b(create (?:a|an|one|two|three|four|five|x|\d+) [^.]*?tokens?)(?: with ([a-z ,]+?))?\. (?:That token gains|Those tokens gain|They gain|It gains) haste until end of turn\.?$/i,(_,x,k)=>x+' with '+(k?k.replace(/ and /,', ')+' and ':'')+'haste.');let m,pay='',cnd='';t=t.replace(/\s*(Activate (?:this ability )?only [^.]*\.|This ability triggers only once each turn\.|Do this only once each turn\.)/gi,x=>{if(/once each turn/i.test(x)&&/trigger|Do this/i.test(x))cnd='?o1';return''}).trim();
  if(m=t.match(/^you may exert ~\. (?:If|When) you do, (.+)$/is)){const r=leff(m[1].replace(/^it (?=can't|gets|gains|has)/i,'~ '));return r.ok&&!r.pay&&!r.cnd?{...r,fx:['exr',...r.fx],pay:'~|'}:{fx:[QT(t)],ok:0}}
  /* "you may exile it. If you do, create a token that's a copy of that creature": it can be declined (request 220) */if(m=t.match(/^you may (?:pay (\d+) life and )?(exile (?:it|that card|target .+? card from (?:your|a) graveyard)\. If you do, create .+)$/is)){const r=lcpT(m[2]);return r?{fx:r,ok:1,cnd:'',pay:m[1]?`~|p${m[1]}`:'~|'}:{fx:[QT(t)],ok:0}}
  if(m=t.match(/^copy target instant or sorcery spell( you control)?\. You may choose new targets for the copy\.?$/i))return{fx:[m[1]?'cs':'cs,a'],ok:1};
  {const W=t.replace(/\.?\s*$/,''),F=q=>{if(/^(Creature|Artifact|Land|Enchantment|Permanent)(\/(Creature|Artifact|Land|Enchantment|Permanent))*$/.test(q.flt))return q.who==='Y'?'mine':q.who==='O'?'opp':'';const L=[...new Set([...q.flt.split('.').filter(x=>!/^(Creature|Artifact|Land|Permanent|Enchantment)$/.test(x)),...(q.who==='Y'?['mine']:q.who==='O'?['opp']:[])])];return L.join('.')};let q,mm;
    if(mm=W.match(/^target (.+?) (?:gets ([+-]\d+)\/([+-]\d+)(?: and has ([a-z ]+))?|has ([a-z ]+)) for as long as ~ remains tapped$/i)){q=lnp(mm[1]);const k=mm[4]||mm[5]?lkw(mm[4]||mm[5]):'';if(q&&k!=null&&q.ts==='c'&&!q.other&&!/other|\//.test(mm[1]+q.flt))return{fx:[`wt,p,${mm[2]||''},${mm[3]||''},${k},c,${F(q)}`],ok:1}}
    if(mm=W.match(/^tap target (.+?)\. (?:it|that creature|that permanent|that land|that artifact) doesn't untap during its controller's untap step for as long as ~ remains tapped$/i)){q=lnp(mm[1]);if(q&&!q.other&&(!/\//.test(q.flt)||!F(q).includes('/'))&&!/attacking|blocked|power|with|without|that/.test(mm[1]))return{fx:[`wt,f,,,,${q.ts},${F(q)}`],ok:1}}
    if(mm=W.match(/^gain control of target (.+?) for as long as (?:you control ~ and )?~ remains tapped$/i)){q=lnp(mm[1]);if(q&&!q.other&&!/\//.test(q.flt)&&!/power|chosen|whose|choice|with|that/.test(mm[1]))return{fx:[`wt,s,,,,${q.ts},${F(q)}`],ok:1}}}
  if(/^(?:you may )?have (?:it|~) deal damage equal to its power to target creature\. If you do, ~ assigns no combat damage this turn\.?$/i.test(t))return{fx:['lac'],ok:1};
  /* "if a creature died this turn, you may pay {1}. If you do, …": the condition and the optional cost together */if(!cnd&&(m=t.match(/^if ([^,]+), (you may (?:pay|sacrifice|discard) .+)$/is))&&!/^(?:it|~|that|they|you do|you don't)\b/i.test(m[1])){const c=lasl(m[1]);if(c){const r=leff(m[2]);if(r.ok&&r.pay&&!r.cnd)return{...r,cnd:'?'+c}}}
  if(m=t.match(/^you may sacrifice (?:it|~)\. (?:If|When) you do, (.+)$/is)){const r=leff(m[1]);return r.ok&&!r.pay&&!r.cnd?{...r,pay:'~|&Y'}:{fx:[QT(t)],ok:0}}
  if(m=t.match(/^you may pay ((?:\{[^}]+\})+|\d+ life)\. (?:If|When) you do, (.+)$/is)){pay='~'+(/^(\{E\})+$/.test(m[1])?'|&E!'+m[1].length/3:/life/.test(m[1])?'|p'+parseInt(m[1]):lcost(m[1])+'|');t=m[2]}
  else if((m=t.match(/^you may (sacrifice (?:a|an|another) [^.]+ or discard an? [^.]*card)\. If you do, (.+)$/is))&&(q=lpay(m[1]))){pay='~'+q;t=m[2]}
  else if(m=t.match(/^you may (sacrifice (?:a|an|another) [^.]+|discard a card)\. (?:If|When) you do, (.+)$/is)){const c=lac(m[1]);if(!c)return{fx:[QT(t)],ok:0,cnd};pay='~'+c.slice(1);t=m[2]}
  if(!cnd&&!pay&&(m=t.match(/^if (?:it|~) was kicked, (.+)$/is))){cnd='?kik';t=m[1]}
  else if((m=t.match(/^you may ([^.]+)\. (?:If|When) you do, (.+)$/is))&&(q=lpay(m[1]))){pay='~'+q;t=m[2]}
  if(!cnd&&!pay&&(m=t.match(/^if ([^,]+), ([^.]+\.?(?: If you do, [^.]+\.)?)$/is))&&(!/^(?:it|~|that|they|you do|you don't(?! control))\b/i.test(m[1])||/^it's (?:not )?your turn$/i.test(m[1])||/^that player has (?:no|[a-z]+ or (?:more|fewer)) cards in hand$/i.test(m[1]))){const c=lasl(m[1]);if(c){cnd='?'+c;t=m[2];if(/^that player has/i.test(m[1]))t=t.replace(/^they lose\b/i,'that player loses').replace(/ damage to them(?=\.?$)/i,' damage to that player')}}
  if(/^counter target spell with the chosen name\.?$/i.test(t))return{fx:['C,A,,nmd'],ok:1,pay,cnd};
  if(/\bcard name\b/i.test(t)){const h=lnaming(t);if(h)return{fx:h,ok:1,pay,cnd}}
  const may0=/^you may /i.test(t);t=t.replace(/^you may /i,'').replace(/^draw (a|two) cards?\. If you do, discard (a|one) card\.?$/i,'draw $1 card, then discard a card.');t=t.replace(/^cast target (instant|sorcery|instant or sorcery) card(?: with mana value (\d+) or less)? from your graveyard without paying its mana cost\. If that spell would be put into (?:a|your) graveyard(?: this turn)?, exile it instead\.?$/i,(_,k,n)=>`castgy ${k.toLowerCase()}${n?' '+n:''}.`);let imf=null;{const q=t.match(/\s*If it's an? ([^,.]+?) card, you may (?:play|cast) (?:it|that card)(?: this turn| until (?:the )?end of (?:turn|your next turn))?\./i);if(q&&/exile the top card of your library/i.test(t)){const z=lnp(q[1]+' card');if(z&&z.who!=='O'&&!/[!:;#]/.test(z.flt)){imf=z.flt;t=t.replace(q[0],' You may cast that card'+(/next turn/i.test(q[0])?' until the end of your next turn':' this turn')+'.')}}}
  const X={may:may0,imf,imn:/(?:play|cast) (?:it|that card|those cards|them) until (?:the )?end of your next turn|until (?:the )?end of your next turn,? you may (?:play|cast)/i.test(t),imp:/you may (?:play|cast) (?:it|that card|those cards|them)(?: this turn| until| for)/i.test(t)||/until (?:the )?end of (?:turn|your next turn),? you may (?:play|cast)/i.test(t)};
  {const h=lxfc(t,X)||!X.imf&&(lxpl(t)||llook(t));if(h)return{fx:h,ok:1,pay,cnd};
    // "if you attacked this turn, exile … Choose one of them. …": several sentences under one condition
    if(!cnd&&!pay&&(m=t.match(/^if ([^,]+), (exile the top [\s\S]+)$/i))){const c=lasl(m[1]),g=c&&lxpl(m[2]);if(g)return{fx:g,ok:1,pay,cnd:'?'+c}}}
  const t0=t;  if(X.imp)t=t.replace(/\s*(?:You may (?:play|cast) (?:it|that card|those cards|them)[^.]*\.|Until (?:the )?end of (?:turn|your next turn),? you may (?:play|cast)[^.]*\.)/gi,'');if(X.imp&&!t.trim())return{fx:[QT(t0)],ok:0,pay,cnd};
  const out=[];let whole=lcl(t,X);/* a delayed second sentence belongs to the first one's object: read below, sentence by sentence */if(whole&&/\. (?!then )[^.]*\bat the beginning of the next end step|\. At the beginning of the next end step,/i.test(t)){const f1=lcl(t.split(/(?<=\.)\s+/)[0],X);if(f1&&JSON.stringify(f1)===JSON.stringify(whole))whole=null}/* a pattern that read only the first sentence and ignored the rest */if(whole){const S=t.split(/(?<=\.)\s+/).filter(x=>x.trim());if(S.length>1&&(S.slice(1).some(x=>{const q=x.match(/^If ([^,]+), /);return q&&!/\bwould\b|\binstead\b|^If you do|^If you don't/i.test(x)&&(/was kicked$/i.test(q[1])||!/^(?:it|that|they|its)\b/i.test(q[1])&&lasl(q[1]))})&&whole.length<S.length))whole=null;/* "If this spell was kicked, … instead", "Then if …", "Create …" or a cast permission that the match ignored */if(whole&&S.length>1&&S.slice(1).some(x=>/^If (?:~|this spell|it) was kicked, .*\binstead\b/i.test(x)||!/^(?:It's still a land|(?:It|They|That token|Those tokens) (?:has|have) ")/i.test(x))){const f1=lcl(S[0],X);if(f1&&JSON.stringify(f1)===JSON.stringify(whole)){const r2=leff(S.slice(1).join(' '));whole=r2.ok&&!r2.pay&&!r2.cnd&&!r2.fx.some(y=>/^\?/.test(y))?[...f1,...r2.fx]:null}}}if(whole)return{fx:whole,ok:1,pay,cnd};
  X.part=/\.\s+\S/.test(t);for(const s of t.split(/(?<=\.)\s+/)){if(!s.trim())continue;{const d=ldelay(s,out);if(d!=null){if(d)out.push(d);continue}}{const b=t.slice(0,t.indexOf(s));EPC=/^For each /i.test(s)&&/\b(?:destroy|exile)\b/i.test(b)&&!/ graveyard/i.test(b)?'G':b?eplBefore(b):''}if(EPC==='G'){const g=lepl(s,X);if(g){out.push(...g);continue}}
    if(/^(if|unless|otherwise|for each|choose|each time|until|whenever|when|at the)\b/i.test(s))return may0?{fx:[QT(t)],ok:0,pay,cnd}:{fx:[...out,QT(t)],ok:0,part:out.length,pay,cnd};
    {const nx=t.slice(t.indexOf(s)+s.length).trim();if(/^each \w+ may\b|^that player may\b/i.test(s)&&/^(?:If|For each|Each (?:other )?(?:player|opponent) who|They|Then|When)\b/.test(nx))return may0?{fx:[QT(t)],ok:0,pay,cnd}:{fx:[...out,QT(t)],ok:0,part:out.length,pay,cnd}}/* what depends on the answer belongs to the question */
    let r=lcl(s,X);if(!r){const ps=s.split(/, then |,? and then | and (?=(?:you |each |target |defending player (?:loses|discards) |draw|gain|lose|create|put|mill|discard|scry|surveil|untap|tap|goad|amass|blight|~|it ))|, (?=(?:draw|create|then|scry|surveil))/i);if(ps.length>1){/* "gain X life and put X counters …, where X is …": every part with X gets the count */const tl=s.match(/,? where X is [^.]+\.?$/i);if(tl)for(let i=0;i<ps.length-1;i++)if(/\bX\b/.test(ps[i]))ps[i]=ps[i].replace(/\.?$/,'')+tl[0];const a=ps.map((x,i)=>{/* "each player may discard their hand and draw …": a part that leaves out its subject belongs to that player */const L0=LEPL;if(ps[i+1]&&!/^(?:you|each|target|~|it)\b/i.test(ps[i+1]))LEPL=1;try{return lcl(x,X)}finally{LEPL=L0}});if(a.every(Boolean))r=a.flat()}}
    if(!r)return{fx:[QT(t)],ok:0,pay,cnd};
    // "destroy target creature. Its controller loses 2 life": the controller of that target (Z), not of the source (X)
    if(/^(?:its|that creature's|that permanent's) controller\b/i.test(s)&&/\btarget (?:creature|permanent|artifact|enchantment|land|nonland permanent|planeswalker)/i.test(t.slice(0,t.indexOf(s))))r=r.map(x=>/^(L|D|Q|H),[^,]*,X(,|$)/.test(x)?x.replace(/^((?:L|D|Q|H),[^,]*,)X/,'$1Z'):x);
    // "attach it to target creature you control. That creature gains …": the target (Z)
    if(/^that creature (?:gains?|gets?)\b/i.test(s)&&/\btarget creature\b/i.test(t.slice(0,t.indexOf(s))))r=r.map(x=>/^b,.*,C$/.test(x)?x.replace(/,C$/,',Z'):x);
    // "You draw cards equal to the sacrificed creature's power, then you gain life equal to its toughness": its = the sacrificed creature
    if(/\b(?:its|that creature's) (?:power|toughness)\b/i.test(s)&&/\bsacrificed creature\b/i.test(t.slice(0,t.indexOf(s))+s.replace(/\b(?:its|that creature's) (?:power|toughness)[\s\S]*$/i,'')))r=r.map(x=>x.replace(/(^|,)tp(?=,|$)/g,'$1sp').replace(/(^|,)tt(?=,|$)/g,'$1st'));
    out.push(...r)}
  return{fx:out,ok:1,pay,cnd}}
/* "sacrifice it at the beginning of the next end step", "return that card to the battlefield under your control at the beginning of the next end step": nes (request 124). Whom "it" means follows from the effect before it */
function ldelay(s,out){
  {const h=lpst(s);if(h)return h}
  const y=s.trim().replace(/\.$/,''),k=out.length-1,last=k>=0?out[k].replace(/^!+/,'').split(','):null;let m;
  // "That creature gains haste." after a card that was put onto the battlefield
  if(/^(?:it|that (?:creature|permanent|card|token)|the (?:creature|artifact|permanent)) gains haste(?: until end of turn)?$/i.test(y)){
    if(last?.[0]==='pa'&&last[1]==='1')return'b,0,0,H,N';
    if(last?.[0]==='J'&&last[1]==='1'&&last[2]==='Y'&&last.length<=4&&!last[4]){out[k]=`J,1,Y,${last[3]||''},h`;return''}
    return null}
  const c=y.match(/^(.+?) at the beginning of the next end step$/i)?.[1]??y.match(/^At the beginning of the next end step, (.+)$/i)?.[1];
  if(!c)return null;
  // one earlier object: a target (Z), this card (S), a card put onto the battlefield (N); nothing before it: the trigger's subject (J)
  const who=/^\w+ ~/.test(c)?'S':!last?'J':last[0]==='p'&&!/^[A-Z]*all/.test(last[3]||'')||last[0]==='S'||/^(?:nbl|J)$/.test(last[0])&&last[1]==='1'||/^(?:b|us)$/.test(last[0])&&last[last.length-1]==='Z'?'Z':
    last[0]==='b'&&last[last.length-1]==='N'||last[0]==='pa'&&last[1]==='1'?'N':last[0]==='b'&&out.every(x=>/^b,/.test(x))?'S':last[0]==='O'&&/^1,[^,]+,Y$/.test(last.slice(1).join())?'O':last[0]==='K'&&last[2]==='x'&&last[3]==='1'?'X':null;
  if(!who)return null;
  const it='(?:it|~|that (?:creature|token|permanent|artifact|card)|the (?:creature|token|artifact))';
  if(m=c.match(new RegExp(`^(sacrifice|destroy|exile) ${it}$`,'i'))){
    const act={s:'s',d:'d',e:'x'}[m[1][0].toLowerCase()];
    if(who==='O'){/* a token has this built in */if(act==='d')return null;out[k]+=','+act;return''}
    return who==='X'?null:`nes,${who},${act}`}
  if(new RegExp(`^(?:its|that creature's) controller sacrifices ${it}$`,'i').test(c))return'ZSN'.includes(who)?`nes,${who},S`:null;
  if(new RegExp(`^return ${it} to (?:its owner's|your) hand$`,'i').test(c))return'XO'.includes(who)?null:`nes,${who},h`;
  if(m=c.match(/^return (?:it|~|that card) to the battlefield( tapped)?( transformed)? under (your|its owner's) control( with (?:a|an additional) \+1\/\+1 counter on it)?$/i)){
    if(who!=='X'&&last)return null;
    const how=(m[1]?'t':'')+(m[2]?'f':'')+(m[4]?'c':'');
    return `nes,${who==='X'?'Z':'J'},${/your/i.test(m[3])?'B':'b'}${how?','+how:''}`}
  return null}
const lcost=s=>[...s.matchAll(/\{([^}]+)\}/g)].map(x=>x[1].replace(/\//g,'').toUpperCase()).map(x=>x.length===1?x:'('+x+')').join('');
// activation cost → 'aCOST|FLAGS'
// "protection from black and from red", "… from creatures", "… from Vampires" → filters for N:pr2; null when the quality is something else (everything, the chosen color …)
function prF(t){if(/^everything$/i.test(t.trim()))return[''];const CL={white:'White',blue:'Blue',black:'Black',red:'Red',green:'Green',multicolored:'multi',monocolored:'mono',creatures:'Creature',artifacts:'Artifact',enchantments:'Enchantment',instants:'Instant',sorceries:'Sorcery',planeswalkers:'Planeswalker',elves:'Elf',wolves:'Wolf',dwarves:'Dwarf',arcane:'Arcane'},r=[];
  for(const x of t.split(/,? and from |, from |, /)){const w=x.trim().toLowerCase();if(CL[w]){r.push(CL[w]);continue}if(/^[a-z]+s$/.test(w)&&!/^(everything|colors?)$/.test(w)&&typeof CTY!=='undefined'&&CTY.has(w[0].toUpperCase()+w.slice(1,-1))){r.push(w[0].toUpperCase()+w.slice(1,-1));continue}if(/^kavu$/.test(w)){r.push('Kavu');continue}return null}return r.length?r:null}
// a cost paid while a spell is cast or a trigger resolves ("exile two cards from your graveyard", "pay {1} and sacrifice a token"): MANA|EXTRAS, or null when lac can't express all of it
function lpay(c){
  // costs with a choice of their own (requests 344 and 345)
  {const m=c.trim().match(/^sacrifice (an?|another) ([^,]+?) or discard a(?:n? ([a-z]+))? card$/i)||c.trim().match(/^discard a(?:n? ([a-z]+))? card or sacrifice (an?|another) ([^,]+)$/i);
    if(m){const dis=/^d/i.test(c.trim()),q=lnp(dis?m[3]:m[2]),d=dis?m[1]:m[3],D=d?lnp(d+' card'):null;
      if(!q||q.who!=='A'||/[!:;&,]/.test(q.flt)||d&&(!D||!D.flt||/[!:;&,]/.test(D.flt)))return null;
      return`|&o!${q.flt||'Permanent'}!${D?D.flt.replace(/\.?Card$/,''):''}${q.other||/another/i.test(dis?m[2]:m[1])?'!o':''}`}}
  {const m=c.trim().match(/^put (a|two) cards? (?:an opponent owns|your opponents own) from exile into (?:that player's graveyard|their owners' graveyards)$/i);if(m)return'|&x!'+(m[1]==='two'?2:1)}
  if(/^exile ~ from your graveyard$/i.test(c.trim()))return'|X';
  {const m=c.trim().match(/^exile ~ from your graveyard and collect evidence (\d+)$/i);if(m)return'|X&e!'+m[1]}
  c=c.trim().replace(/\bfrom it$/i,'from ~').replace(/ and (?=(?:pay|exile|sacrifice|return|tap|discard|remove) |\d+ life$)/gi,', ').replace(/, (?=\d+ life$)/,', pay ').replace(/\bpay ((?:\{[0-9WUBRGC]\})+)/gi,'$1');
  if(/\bor (?:pay|discard|sacrifice|exile)\b|\{X\}|\bX\b/i.test(c))return null;const r=lac(c),m=r&&r.match(/^a([^|]*)\|([^&]*)(.*)$/);if(!m)return null;
  const q=m[2].match(/^(?:p(\d+))?(?:Q(\d+))?$/);if(!q)return null;return m[1]+'|'+(q[1]?'p'+q[1]:'')+m[3]+(q[2]?'&C!'+q[2]:'')}
// "As an additional cost to cast ~, you may …" and teamwork (request 341): a kicker with a name of its own (N:kk,COST,a).
// "If ~'s additional cost was paid", "If evidence was collected", "If a Dragon was beheld" … all ask whether it was paid.
const KICKTWO=/^Choose one\. If (?:~|it) was kicked, choose (?:both|two) instead\./;
function paidExtra(lines,fx,ab){
  const k=lines.findIndex(l=>/^Teamwork \d+$|^(?:[A-Z][\w' ]+ \u2014 )?As an additional cost to cast ~, you may /.test(l));if(k<0)return;
  const l=lines[k],m=l.match(/^(?:Teamwork (\d+)|(?:[A-Z][\w' ]+ \u2014 )?As an additional cost to cast ~, you may ([^.]+)\.)$/);if(!m)return;
  let cost=m[2]||'';
  // "reveal a Dragon card … If you revealed a Dragon card or controlled a Dragon as you cast ~" is the same choice as to behold one
  const D=cost.match(/^reveal an? ([A-Z][a-z]+) card from your hand( or choose an? \1 you control)?$/),asCast=D&&new RegExp('\\byou revealed an? '+D[1]+' card or controlled an? '+D[1]+' as you cast ~','g');
  const rest=lines.filter((x,j)=>j!==k);
  if(D&&(D[2]||rest.some(x=>x.match(asCast))))cost='behold a '+D[1];
  const c=m[1]?`|&w!${m[1]}`:lpay(cost);if(!c||/[&]C!/.test(c)||/x/.test(c.split('|')[1].split('&')[0]))return;
  const out=rest.map(x=>{
    let y=x.replace(/(?:~'s|\bits) additional cost was paid\b|\bevidence was collected\b|\ban? [A-Z][a-z]+(?: creature)? was beheld\b|(?:~|\bit)(?: was|'s) cast using teamwork\b/g,'~ was kicked');
    if(asCast)y=y.replace(asCast,'~ was kicked');
    return y.replace(/(^|\. )([^.]+?) instead if ~ was kicked\./g,(w,a,b)=>a+'If ~ was kicked, '+b[0].toLowerCase()+b.slice(1)+' instead.');
  });
  if(out.some(x=>/additional cost|\bevidence was|\bbeheld\b|teamwork|\byou revealed\b|\bthis way\b/i.test(x))||!out.some(x=>/~ was kicked/.test(x)))return;
  const F=`N:kk,${c},a`;
  lines.length=0;lines.push(...out);fx.push(F);ab.push({tr:['N'],fx:[F],ok:1,txt:l});
}
// what the second cost asks for on top of the first one, or null if it isn't simply more (awaken)
function lcostMore(a,b){
  const x=parseCost(a||''),y=parseCost(b),P=[...y.pips];
  for(const s of x.pips){const k=P.indexOf(s);if(k<0)return null;P.splice(k,1)}
  return x.x||y.x||y.g<x.g?null:(y.g>x.g||!P.length?String(y.g-x.g):'')+P.join('');
}
function lac(c){LVAR='';let m='',fl='',ex=[],gyc=0;for(const p0 of c.split(/, (?:and )?/)){const p=p0.trim();let q,r;
    if(r=lvarCost(p)){if(ex.some(x=>/![xX]/.test(x)))return null;ex.push(r)}
    else if(/^(\{[^}]+\})+$/.test(p)){for(const x of p.match(/\{[^}]+\}/g)){if(x==='{T}')fl+='T';else if(/^\{(Q|E)\}$/.test(x))return null;else m+=lcost(x)}}
    else if(/^sacrifice (~|this \w+)$/i.test(p))fl+='s';else if(r=p.match(/^pay (\d+) life$/i))fl+='p'+r[1];
    else if(r=p.replace(/ or an? /,' or ').match(/^sacrifice (a|an|another|two|three|four|five) (.+)$/i)){q=lnp(r[2]);if(!q)return null;ex.push(`&S!${q.flt||'Permanent'}!${ln(r[1])||1}${/another/i.test(r[1])||q.other||/^other /i.test(r[2])?'!o':''}`)}
    else if(r=p.match(/^behold (a|an) ([A-Z][a-z]+(?: creature)?)$/)){q=lnp(r[2]);if(!q||!q.flt||/[!:;&,.]/.test(q.flt))return null;ex.push(`&V!${q.flt}!1!b`)}else if(r=p.match(/^reveal (a|an) (.+?) card from your hand$/i)){q=lnp(r[2]+' card');if(!q||/[!:;&,]/.test(q.flt))return null;const F=q.flt.replace(/\.?Card$/,'').replace(/^Card\.?/,'');if(!F)return null;ex.push(`&V!${F}!1`)}else if(r=p.match(/^discard (a|an|two) cards? at random$/i))ex.push('&D!'+ln(r[1])+'!!r');else if(r=p.match(/^discard (a|an|two) (?:(\w+) )?cards?$/i)){let F='';if(r[2]){q=lnp(r[2]+' card');if(!q||/[!:;&]/.test(q.flt))return null;F=q.flt.replace(/\.?Card$/,'').replace(/^Card\.?/,'')}ex.push('&D!'+ln(r[1])+(F?'!'+F:''))}
    else if(r=p.match(/^exile (a|an|one|two|three|four|five|six|seven|eight|nine|ten) (?:(.+?) )?cards?(?: other than ~)? from your graveyard$/i)){let F='';if(r[2]){q=lnp(r[2]+' card');if(!q||/[!:;&]/.test(q.flt))return null;F=q.flt.replace(/\.?Card$/,'').replace(/^Card\.?/,'')}ex.push(`&G!${F}!${ln(r[1])}`)}
    else if(r=p.match(/^return (a|an|another|two|three|four|five) (.+?) you control to (?:its|their) owner(?:'s|s') hand$/i)){q=lnp(r[2]);if(!q||/[!:;&]/.test(q.flt))return null;ex.push(`&R!${q.flt||'Permanent'}!${/another/i.test(r[1])?'1!o':ln(r[1])}`)}
    else if(r=p.match(/^put (a|two) cards? (?:an opponent owns|your opponents own) from exile into (?:that player's graveyard|their owners' graveyards)$/i))ex.push('&x!'+(/^a$/i.test(r[1])?1:2));
    else if(r=p.match(/^tap (a|an|two|three|four|five) untapped (.+?) you control$/i)){q=lnp(r[2]);if(!q||/[!:;&]/.test(q.flt))return null;ex.push(`&T!${q.flt||'Permanent'}!${ln(r[1])}`)}
    else if((r=p.match(new RegExp('^remove '+LNR+' '+LKI+' counters? from (~|this \\w+)$','i')))&&ln(r[1])&&/^\d+$/.test(ln(r[1]))&&lck(r[2])){const k=lck(r[2]);if(CTG.test(k))ex.push(`&C!${ln(r[1])}!${k}`);else fl+='Q'+ln(r[1])}
    else if((r=p.match(/^exile (a|an|one|two|three) (?:(.+?) )?cards? from your hand$/i))){let F='';if(r[2]){q=lnp(r[2]+' card');if(!q||/[!:;&]/.test(q.flt))return null;F=q.flt.replace(/\.?Card$/,'').replace(/^Card\.?/,'');if(!F)return null}ex.push(`&H!${F}!${ln(r[1])}`)}
    /* +1/+1 counters from any of your creatures; "tap another untapped …" only together with {T}, which taps ~ first */else if(r=p.match(/^remove a \+1\/\+1 counter from (?:a creature|among creatures) you control$/i))ex.push('&K!1'); // two or more "from among" may come from one creature: &K takes one from each
    else if((r=p.match(/^tap another untapped (.+?) you control$/i))&&fl.includes('T')){q=lnp(r[1]);if(!q||/[!:;&]/.test(q.flt))return null;ex.push(`&T!${q.flt||'Permanent'}!1`)}
    /* without {T} the source has to be left out by the cost itself */else if(r=p.match(/^tap (?:another|(two|three|four|five) other) untapped (.+?) you control$/i)){q=lnp(r[2]);if(!q||/[!:;&]/.test(q.flt))return null;ex.push(`&T!${q.flt||'Permanent'}!${r[1]?ln(r[1]):1}!o`)}
    else if(/^remove a counter from a permanent you control$/i.test(p))ex.push('&c!1');else if(/^pay (\{E\})+$/i.test(p))ex.push('&E!'+p.match(/\{E\}/gi).length);else if(r=p.match(/^pay (\w+) \{E\}$/i)){const n=ln(r[1]);if(!/^\d+$/.test(n||''))return null;ex.push('&E!'+n)}else if(/^exile (?:~|this (?:creature|artifact|enchantment|land|permanent))$/i.test(p))fl+='E';
    else if((r=p.match(/^mill (a card|\w+ cards)$/i))&&/^\d+$/.test(ln(r[1].split(' ')[0])||''))ex.push('&m!'+ln(r[1].split(' ')[0]));
    else if((r=p.match(/^exile the top (?:(\w+) cards|card) of your library$/i))&&/^\d+$/.test(r[1]?ln(r[1])||'':'1'))ex.push('&t!'+(r[1]?ln(r[1]):1));
    else if((r=p.match(/^put (\w+) -1\/-1 counters? on ~$/i))&&/^\d+$/.test(ln(r[1])||''))ex.push('&n!'+ln(r[1]));
    else if(r=p.match(/^blight (\d+)$/i))ex.push('&b!'+r[1]);else if(r=p.match(/^collect evidence (\d+)$/i))ex.push('&e!'+r[1]);else if(/^forage$/i.test(p))ex.push('&f');
    else if(/^discard your hand$/i.test(p))ex.push('&A');
    else if(/^return ~ to its owner's hand$/i.test(p))ex.push('&h');
    else if(/^exile (?:~|this card) from your graveyard$/i.test(p)){fl+='E';gyc=1} // g offers it from the graveyard, E pays self-exile
    else if(/^(exile|remove|tap|put|return|reveal|discard|sacrifice|pay|exert|mill|collect|waterbend|forage|behold)/i.test(p))fl+='x';else return null}
  return(gyc?'g':'a')+m+'|'+fl+ex.join('')}
// trigger → list of codes
// "… during your turn" becomes the condition my; a trigger that already has a condition is left to a prompt
// Attack and damage triggers that say who is attacked or damaged (kE, kY, kO, kp… in combat.js; HO, hY, hpY, dn).
// null: another reader's business. o: "for the first time each turn" is left to a prompt.
function attackedTrig(t,s){
  let m,q;
  if(/first time each turn|\balone\b/i.test(s))return null;
  const flt=x=>{const z=lnp(x);return z&&!z.other&&!/[!:;?,]/.test(z.flt)&&/Creature|^[A-Z]/.test(z.flt)?z:null};
  const YOU='you',YOUW='you (?:or a planeswalker you control|and\\/or (?:one or more|a) planeswalkers? you control)',
    OPP='(?:one of your opponents|an opponent)',OPPW='one of your opponents or a planeswalker (?:they control|an opponent controls)';
  const target=x=>new RegExp('^'+YOU+'$','i').test(x)?'Y':new RegExp('^'+YOUW+'$','i').test(x)?'Yw':new RegExp('^'+OPP+'$','i').test(x)?'O':new RegExp('^'+OPPW+'$','i').test(x)?'Ow':null;
  if(m=t.match(/^(?:a|an) (.+?) attacks(?: (you|one of your) ?(.*))?$/i)){
    if(/^(player|opponent)$/i.test(m[1])){ // "a player attacks you with two or more creatures"
      let w=((m[2]||'')+' '+(m[3]||'')).trim(),n='';
      const c=w.match(/^(.+?) with (two|three|four|five|one) or more creatures$/i);
      if(c){w=c[1];if(c[2].toLowerCase()!=='one')n='?amt!'+ln(c[2])}
      if(/^one of your opponents$/i.test(w))return/player/i.test(m[1])?['kpO='+n]:null;
      const k=target(w);
      return k&&k[0]==='Y'?['kp'+k+'='+n]:null;
    }
    q=flt(m[1]);if(!q||q.who==='Y')return null;
    const side=q.who==='O'?'.opp':'',w=((m[2]||'')+' '+(m[3]||'')).trim();
    if(!w)return side?null:['kE='+q.flt];
    const k=target(w);
    return k?['k'+k+'='+q.flt+side]:null;
  }
  if(/^an opponent attacks one or more planeswalkers you control$/i.test(t))return['kpW='];
  if(/^an opponent attacks a planeswalker you control with one or more creatures$/i.test(t))return['kW='];
  if(/^an opponent attacks another one of your opponents$/i.test(t))return['kpO=?ato'];
  if(/^an opponent draws their second card each turn$/i.test(t))return['wO2'];
  if(/^a player attacks one or more of your opponents$/i.test(t))return['kqO='];
  if(m=t.match(/^(one|two|three|four|five) or more (.+?) attack (.+)$/i)){
    const n=m[1].toLowerCase()==='one'?'':'?amt!'+ln(m[1]);
    q=flt(m[2]);if(!q||q.who==='O')return null;
    if(q.who==='Y')return/^(?:a player|an opponent)$/i.test(m[3])?['kp='+q.flt+n]:null;
    const k=target(m[3]);
    return k?['kp'+k+'='+q.flt+n]:null;
  }
  if(/^you attack a player$/i.test(t))return['kp='];
  if((m=t.match(/^you attack a player with (one|two|three|four|five) or more (.+)$/i))&&(q=flt(m[2]))&&q.who==='A')return['kp='+q.flt+(m[1].toLowerCase()==='one'?'':'?amt!'+ln(m[1]))];
  if(m=t.match(/^(a|an|one or more) (.+?) deals? combat damage to (one of your opponents|you)$/i)){
    q=flt(m[2]);if(!q||q.who==='Y')return null;
    const F=q.flt+(q.who==='O'?'.opp':''),many=/^one/i.test(m[1]);
    if(/^you$/i.test(m[3]))return[(many?'hpY=':'hY=')+F];
    return many?null:['HO='+F];
  }
  if(/^a source you control deals noncombat damage to an opponent$/i.test(t))return['dn='];
  return null;
}
// Who "that player" is in such a trigger: X is the attacking player or the creature's controller, F the attacked or damaged one.
function attackedText(tr,rest){
  const k=tr?.length===1?String(tr[0]).split('=')[0]:'';
  // "one or more creatures attack you, those creatures get …" is the same as one trigger for each of them
  if(/^kp[YO]w?$/.test(k)&&!/\?/.test(tr[0])&&/^those creatures (?:get|gain) [^.]* until end of turn\.?$/i.test(rest))
    return[[tr[0].replace(/^kp/,'k')],rest.replace(/^those creatures get\b/i,'it gets').replace(/^those creatures gain\b/i,'it gains').replace(/\band gain\b/i,'and gains')];
  if(/^(?:k[EYO]w?|HO|hY)$/.test(k)) // the creature is "it" in every wording
    rest=rest.replace(/^that creature (gets|gains)\b/i,'it $1').replace(/^(~ deals [^.]*damage[^.]*?) to it\b/i,'$1 to that creature');
  if(/^(?:kOw?|HO|dn)$/.test(k))return[tr,rest.replace(/\b(that|defending) (?:player|opponent)\b/gi,'defending player')];
  if(/^k[pq]Ow?$/.test(k)){
    if(/\bthat player\b/i.test(rest))return[tr,rest.replace(/\bthat player\b/gi,'the player in question')]; // could be either: a prompt
    return[tr,rest.replace(/\bthat attacking player\b/gi,'that player').replace(/\bthat opponent\b/gi,'defending player')];
  }
  if(k==='wO2')return[tr,rest.replace(/^they lose\b/i,'that player loses')];
  if(/^kp?Yw?$/.test(k))return[tr,rest.replace(/\bthat opponent\b/gi,'that player')];
  return[tr,rest];
}
/* request 226: what a cast or target trigger does to "that spell", its caster or "it": texts leff reads, or the finished effect */
function lbody(tr,t){
  if(tr.every(x=>/^cA?=|^C=/.test(x))){let c='',m;
    // the creature spell itself enters with more counters
    if(tr.length===1&&/^c=[^?~]*Creature/.test(tr[0])&&(m=t.match(/^(?:it|that creature) enters with (an|two|three) additional \+1\/\+1 counters? on it\.?$/i)))return{fx:['srd,'+{an:1,two:2,three:3}[m[1].toLowerCase()]],ok:1};
    let r=t.replace(/^if no mana was spent to cast (?:it|that spell), /i,()=>{c='unpaid';return''}).replace(/^if no colored mana was spent to cast (?:it|that spell), /i,()=>{c='nocol';return''});
    if(m=r.match(/^counter (?:it|that spell)(?: unless (?:that player|its controller|they) pays? \{(\d+)\})?\.?$/i))return{fx:[`C,A,${m[1]||''}`],ok:1,cnd:c?'?'+c:''};
    if(m=r.match(/^you may (.+?) unless (?:that player|they) pays? \{(\d+)\}\.?$/i)){const e=leff(m[1]+'.');return e.ok&&!e.cnd&&!e.pay&&e.fx.length===1&&/^(?:D|H),\d+,?Y?$/.test(e.fx[0])?{fx:[`tx,${m[2]},mayd,${e.fx[0]}`],ok:1,cnd:c?'?'+c:''}:null}
    if(c){const e=leff(r.replace(/\bthat spell\b/g,'it'));return e.ok&&!e.cnd&&!e.pay?{...e,cnd:'?'+c}:null}
    return null}
  if(tr.length===1&&/^zt[as](?![a-z])/.test(tr[0])&&/^return (?:it|that creature) to its owner's hand\.?$/i.test(t))return{fx:['sj,h'],ok:1};
  if(tr.every(x=>/^z(?:sa?|ia?|t[as])(?![a-zA-Z])/.test(x))){const r=t.replace(/\bthat spell(?: or ability)?'s controller\b/gi,(w,i)=>i?'that player':'That player');return r!==t?{t:r}:null}
  if(tr.every(x=>/^(?:btA|ddA|bkA)=/.test(x))){const c=/^if it isn't being declared as an attacker, /i.test(t),r=(c?t.slice(t.indexOf(',')+2):t).replace(/^(destroy|tap|untap) it\b/i,'$1 that creature').replace(/\b(counters?) on it\b/gi,'$1 on that creature').replace(/^that creature (gets|gains)\b/i,'it $1').replace(/^it (deals|doesn't)\b/i,'that creature $1');if(c){const e=leff(r);return e.ok&&!e.cnd?{...e,cnd:'?^dcl'}:null}return r!==t?{t:r}:null}
  if(tr.every(x=>/^tmA=/.test(x))){t=t.replace(/^gain control of that (?:artifact|creature|permanent) until the end of your next turn(?=\.?$)/i,'__gc');if(/^__gc/.test(t))return{fx:['sj,S,N'],ok:1,cnd:''};const c=/^if it's not that player's turn, /i.test(t);let r=(c?t.slice(t.indexOf(',')+2):t).replace(/\bthat (?:land|artifact|permanent)\b/gi,(w,i)=>i?'that creature':'That creature').replace(/\bto the player\b/i,'to that player');
    if(c){const e=leff(r);return e.ok&&!e.cnd?{...e,cnd:'?^evact'}:null}return r!==t&&leff(r).ok?{t:r}:null}
  if(tr.length===1&&/^pds/.test(tr[0])){let r=t.replace(/^destroy it\.?$/i,'destroy that creature.');if(/^return it to its owner's hand\.?$/i.test(t))return{fx:['sj,h'],ok:1};return r!==t?{t:r}:null}
  return null}
function ltrig(s){/* "TRIGGER or whenever/when/at TRIGGER": both triggers with the same effect, when each side is known on its own (Shrine of Burning Rage) */{const o=s.trim().match(/^(.+?) or (?:whenever|when|at) (.+)$/i);if(o){const x=ltrig(o[1]),y=ltrig(o[2]);/* a condition on one side ("during your turn") would not line up with the database's plain trigger: leave those to a prompt */if(x&&y&&![...x,...y].some(t=>t.includes('?')))return[...new Set([...x,...y])];return null}}
  /* request 219 */{let q=s.trim().match(/^(an opponent|another player) casts (a|an|a noncreature) spell from anywhere other than their hand$/i);if(q)return[(/non/i.test(q[2])?'C=nonCreature':'C=')+'?nh'];
    q=s.trim().match(/^you create one or more (?:(creature|artifact|treasure|food|clue) )?tokens$/i);if(q)return['tc'+(q[1]?'='+cap1(q[1].toLowerCase()):'')+'?ob']}
  let m=s.trim().match(/^(you cast (?:a|an)(?: .+?)? spell) from (anywhere other than your hand|exile|your hand)$/i);if(m){const r=ltrig0(m[1]),k={'anywhere other than your hand':'nh',exile:'fex','your hand':'^nh'}[m[2].toLowerCase()];return r&&r.length===1&&/^c/.test(r[0])?[r[0]+(r[0].includes('?')?'&':'?')+k]:null}
  {const f=s.trim().match(/^you cast your first (spell|noncreature spell) (each turn|during each opponent's turn|during each of your turns)$/i);if(f){const n=/non/i.test(f[1]);return[(n?'c=nonCreature?spn1':'c=?sp1')+({'each turn':'',"during each opponent's turn":'&^my','during each of your turns':'&my'})[f[2].toLowerCase()]]}}
  let r=ltrig0(s);if(r&&/^one or more /i.test(s.trim()))r=r.map(t=>/^(n|nA|m|dY|dA|dO)=/.test(t)&&!t.includes('?')?t+'?ob':t); // once per event, not per creature
  if(!r||!/ during your turn$/.test(s.trim()))return r;return r.map(t=>t+(t.includes('?')?'&':'?')+'my')}
/* request 227: "becomes the target of a spell (or ability)" and "a creature deals damage to you" */
function ltgt(s){
  let m=s.match(/^(~|this \w+) (enters|attacks|attacks, blocks,) or (becomes the target of .+)$/i);
  if(m){const a=m[2]==='attacks, blocks,'?['k','bk']:[m[2]==='enters'?'e':'k'],b=ltgt('~ '+m[3]);return b&&[...a,...b]}
  m=s.match(/^(.+?) becomes the target of a spell( or ability)?( an opponent controls| you control)?( for the first time each turn)?$/i);
  if(m){const ab=!!m[2],w=/opponent/.test(m[3]||'')?'O':m[3]?'Y':'';
    if(/^(?:~|this \w+)$/i.test(m[1])){const C=[w==='O'?'xo':w==='Y'?'xy':'',m[4]?'o1!f':''].filter(Boolean);return[(ab?'zsa':'zs')+(C.length?'?'+C.join('&'):'')]}
    if(m[4])return null;const k=m[1].match(/^(a|an|another) (.+)$/i),q=k&&lnp(k[2]);if(!q||/[!:;,?~&]/.test(q.flt)||q.other)return null;
    const F=q.flt||'perm',oth=/another/i.test(k[1])?'oth':'';
    if(q.who==='Y'&&w==='O')return[(ab?'zia=':'zi=')+F+(oth&&'?'+oth)];
    if(/\//.test(F)&&q.who!=='A')return null;const C=[w?'tby!'+w:'',oth].filter(Boolean);
    return[(ab?'zta=':'zts=')+F+(q.who==='Y'?'.mine':q.who==='O'?'.opp':'')+(C.length?'?'+C.join('&'):'')]}
  if(m=s.match(/^a (creature|permanent) deals damage to you$/i))return['pds='+(/^c/i.test(m[1])?'Creature':'perm')];
  if(/^an opponent plays a land$/i.test(s))return['mp=Land'];
  return null}
// "you activate an ability of an artifact that isn't a mana ability" (requests 301 and 302). An ability that could be a mana ability stays unread:
// those are never announced.
// "a nonland card name" → the filter of nmc and N:cnm; null when the words aren't understood
function lnmk(w,basic){
  const K=(w||'').toLowerCase().split(/[\s,]+/).filter(Boolean).map(x=>({nonland:'nonLand',noncreature:'nonCreature',nonartifact:'nonArtifact',nonbasic:'nonBasic',creature:'Creature',artifact:'Artifact',land:'Land'})[x]);
  return K.includes(undefined)?null:[...K,...(basic?['nonBasic']:[])].join('.');
}
/* requests 309 and 310: "Choose a card name. Search target opponent's …": nmc and the effects that look for the name */
function lnaming(t){
  let m=t.trim().replace(/\.?$/,'.').match(/^choose (?:a|an) ((?:non)?[a-z, ]*?) ?card name( other than a basic land card name)?(?:\.|, then) (.+)$/is);
  if(!m)return null;
  const k=lnmk(m[1],m[2]);if(k==null)return null;
  const fx=['nmc'+(k?','+k:'')],r=m[3].trim(),who=x=>/opponent/i.test(x)?'To':/^that/i.test(x)?'X':'T';
  const more=(c,e)=>{const z=leff(e.replace(/^\w/,x=>x.toUpperCase()).replace(/\.?$/,'.'));return z.ok&&!z.pay&&!z.cnd&&z.fx.length&&z.fx.every(x=>!/^[?!]/.test(x))?z.fx.map(x=>`?>${c}:`+x):null};
  const SRCH="'s graveyard, hand, and library for (all|any number of|up to \\w+) cards with (?:that|the chosen) name and exile them\\.";
  const cnt=x=>/^up to/i.test(x)?ln(x.slice(6)):'';
  if(m=r.match(new RegExp('^search (target player|target opponent)'+SRCH+" (?:then )?that player shuffles(?:, then (?:(draws a card)|(creates a 2/2 black Zombie creature token)) for each card exiled from their hand this way)?\\.$",'i')))
    return[...fx,`xnn,${who(m[1])},${cnt(m[2])}${m[3]?',d':m[4]?',z':''}`.replace(/,$/,'')];
  if(m=r.match(new RegExp("^target player reveals their hand\\. ~ deals (\\w+) damage to that player for each card with the chosen name revealed this way\\. search that player"+SRCH+' then that player shuffles\\.$','i')))
    return[...fx,'dnn,T,0',`L,nmt*${ln(m[1])},U,d`,'xnn,U'+(cnt(m[2])?','+cnt(m[2]):'')];
  if(m=r.match(/^(target player|target opponent) reveals their hand and discards all cards with that name\.$/i))return[...fx,'dnn,'+who(m[1])];
  if(m=r.match(/^(target player|target opponent) reveals their hand\. that player discards a card with that name\. if they can't, you draw a card\.$/i))return[...fx,`dnn,${who(m[1])},1`,'?>^nmt:D,1,Y'];
  if(m=r.match(/^that player reveals their hand\. if a card with the chosen name is revealed this way, ([^.]+\.)$/i)){const z=more('nmt',m[1]);return z&&[...fx,'dnn,X,0',...z]}
  if(m=r.match(/^reveal (a card at random from your hand|the top card of your library)\. if that card has the chosen name, ([^.]+\.)$/i)){const z=more('nmt',m[2]);return z&&[...fx,/hand$/i.test(m[1])?'nrv,R':'nrv,L',...z]}
  if(m=r.match(/^(target player|target opponent) mills a card\. if a card with the chosen name was milled this way, ([^.]+\.)(?: otherwise, ([^.]+\.))?$/i)){
    if(/\bits\b/i.test(m[2]))return null;
    const z=more('nmt',m[2]),y=m[3]?more('^nmt',m[3]):[];return z&&y&&[...fx,`I,1,${who(m[1])}`,'nrv,M',...z,...y]}
  if(m=r.match(/^exile the top (\w+) cards of your library, then reveal cards from the top of your library until you reveal a card with the chosen name\. put that card into your hand and exile all other cards revealed this way\.$/i))return[...fx,'cns,'+ln(m[1])];
  if(/^reveal cards from the top of your library until you reveal a card with that name, then put that card into your hand\. exile all other cards revealed this way, and you lose 1 life for each of the exiled cards\.$/i.test(r))return[...fx,'cns,0,l'];
  if(m=r.match(/^reveal the top (\w+) cards of your library(?: and put all of them with that name into your hand\. (exile the rest|put the rest into your graveyard)|\. put all cards with the chosen name from among them into your hand and the rest into your graveyard)\.$/i))return[...fx,`tnn,${ln(m[1])},${/^exile/i.test(m[2]||'')?'ex':'gy'}`];
  if(/^target player reveals cards from the top of their library until a card with that name is revealed\. if it is, that player puts the rest of the revealed cards into their graveyard and puts the card with the chosen name on top of their library\. otherwise, the player shuffles\.$/i.test(r))return[...fx,'tnv,T'];
  if(m=r.match(/^(target opponent|target player) reveals (a card|x cards) at random from their hand\. (?:then that player discards all cards with that name revealed this way|if that card has the chosen name, that player discards it)\.$/i))return[...fx,`nrv,${who(m[1])},${/^x/i.test(m[2])?'x':1}`];
  return null;
}
// what a permanent does with the name chosen as it entered (filter word nmd)
function lnamedStatic(s){
  let m;
  if(m=s.match(/^As (?:~|this \w+) enters, (look at an opponent's hand, then )?choose (?:a|an|any) ((?:non)?[a-z, ]*?) ?card name( other than a basic land card name)?$/i)){const k=lnmk(m[2],m[3]);return k==null?null:['N:cnm'+(k||m[1]?','+k:'')+(m[1]?',look':'')]}
  if(!/\bwith the chosen name\b/i.test(s))return null;
  if(/^Spells with the chosen name can't be cast$/i.test(s))return['N:nc,nmd,A'];
  if(/^Your opponents can't cast spells with the chosen name(?: \([^)]*\))?$/i.test(s))return['N:nc,nmd'];
  if(m=s.match(/^Activated abilities of sources with the chosen name can't be activated( unless they're mana abilities)?$/i))return['N:nca,nmd,A'+(m[1]?',n':'')];
  if(m=s.match(/^Activated abilities of sources with the chosen name cost \{(\d+)\} more to activate( unless they're mana abilities)?$/i))return[`N:acl,nmd,-${m[1]},A,0${m[2]?'m':''}`];
  if(m=s.match(/^Spells (your opponents cast )?with the chosen name( you cast)? cost \{(\d+)\} (more|less) to cast$/i))return[`N:c,nmd,${/less/i.test(m[4])?'-':''}${m[3]},${m[1]?'O':m[2]?'Y':'A'}`];
  return null;
}
function lused(s){
  let m=s.match(/^(?:an|a loyalty) ability of (?:equipped|enchanted) (?:creature|permanent) is activated that isn't a mana ability$/i);
  if(m)return['xaX'];
  m=s.match(/^(you|an opponent|a player) activates? (an|a loyalty) ability(?: of (enchanted planeswalker|(?:an? )?[A-Za-z][A-Za-z, ]*?))?(?: on the battlefield)?( that isn't a mana ability)?$/i);
  if(!m||!m[4]&&!/loyalty/i.test(m[2])&&!/planeswalker$/i.test(m[3]||''))return null;
  const who={you:'','an opponent':'O','a player':'A'}[m[1].toLowerCase()],loy=/loyalty/i.test(m[2]);
  if(/^enchanted/i.test(m[3]||''))return who||!loy?null:['xaX?abk!L'];
  let flt='';
  if(m[3]){const q=/permanent$/i.test(m[3])?{flt:'perm'}:lnp(m[3].replace(/, or |, /g,' or ').replace(/ or (?:a |an )/g,' or '));if(!q?.flt||/[!:;,?~|]/.test(q.flt))return null;flt=q.flt}
  return[`xa${who}${flt?'='+flt:''}${loy?(flt?'':'=')+'?abk!L':''}`];
}
function ltrig0(s){
  {const w=ltgt(s.trim());if(w)return w}
  {const w=lused(s.trim());if(w)return w}
  if(/^you commit a crime( during your turn)?$/i.test(s.trim()))return[/during/.test(s)?'cri?my':'cri'];
  if(/^day becomes night or night becomes day$/i.test(s.trim()))return['swi'];
  if(/^an opponent searches their library$/i.test(s.trim()))return['srO'];
  if(/^you or a permanent you control becomes the target of a spell or ability an opponent controls$/i.test(s.trim()))return['zty'];
  /* request 100: a card is put into a graveyard from anywhere, a card leaves your graveyard. "one or more" would need one trigger for several cards */
  {const w=s.trim(),a=w.match(/^(?:a|an|another) (.+? )?card is put into (a|an opponent's|your) graveyard from anywhere( other than the battlefield)?( for the first time each turn| during your turn)?$/i),b=!a&&w.match(/^(?:a|an) (.+? )?card leaves your graveyard( during your turn)?$/i);
    if(a||b){const k=(a||b)[1],q=k?lnp(k+'card'):{flt:'',who:'A'};if(!q||q.other||q.who!=='A'||/[!:;,?~]/.test(q.flt))return null;const F=q.flt==='Card'?'':q.flt,C=[];
      if(a?.[3])C.push('^zone!bf');const z=(a?a[4]:b[2])||'';if(/first/.test(z))C.push('o1');if(/during/.test(z))C.push('my');
      return[(a?{a:'pgA',"an opponent's":'pgO',your:'pgY'}[a[2].toLowerCase()]:'lgE')+(F?'='+F:'')+(C.length?'?'+C.join('&'):'')]}}
  // lane: white-blue creatures
  {const w=s.trim().match(/^you attack with one or more (.+)$/i),q=w&&lnp(w[1]);if(q&&q.flt&&!q.who?.match(/O/)&&!/[!:;&,?]/.test(q.flt))return['k2='+q.flt]}
  // lane: black-red creatures
  // lane: green, multicolor and colorless creatures
  // lane: white, blue and black spells
  // lane: red, green and multicolor spells
  // lane: other permanents
  {const w=s.trim().toLowerCase();if(w==='your commander enters or attacks')return['n=cmd','k=cmd'];if(w==='your commander enters')return['n=cmd'];if(w==='your commander attacks')return['k=cmd'];
    if(w==='a creature you control of the chosen type enters or attacks')return['n=Creature.@','k=Creature.@']}
  // "~ attacks while you control a creature with power 4 or greater": the plain trigger with a condition
  {const w=s.trim().match(/^(~ attacks) while (you control .+)$/i),c=w&&lasl(w[2]);if(c&&!/[?>]/.test(c))return['k?'+c]}
  if(/^one or more creatures attack$/i.test(s.trim()))return['kA'];
  // request 318: tapped for mana. tms: this one, tmA=FILTER: whoever taps it
  if(/^you tap (?:~|this \w+) for mana$/i.test(s.trim()))return['tms'];
  {const w=s.trim().match(/^(a player|an opponent|you) taps? (an?) (.+?) for mana$/i)||s.trim().match(/^(a|an) ()(.+?) is tapped for mana$/i),q=w&&!/enchanted|equipped/i.test(w[3])&&lnp(w[3]);
    if(q&&q.flt&&!q.other&&!/[!:;&,?@~]/.test(q.flt)){const x=/^you/i.test(w[1])||q.who==='Y'?'.mine':/^an opp/i.test(w[1])||q.who==='O'?'.opp':'';return['tmA='+q.flt.split('/').map(f=>f+x).join('/')]}}
  // tapped, dealt damage or blocking, whoever controls it (btA, bt1, ddA, bkA)
  {const w=s.trim().match(/^(a|an|another|one or more) (.+?) (becomes?) tapped( during your turn)?$/i)||s.trim().match(/^(a|an|another) (.+?) (is) dealt damage( during your turn)?$/i)||s.trim().match(/^(a|an|another) (.+?) (blocks)( during your turn)?$/i),
      q=w&&!/^(?:~|this )/.test(w[2])&&!/enchanted|equipped|target|this way/i.test(w[2])&&lnp(w[2]);
    if(q&&!/[!:;&,?@~]/.test(q.flt)&&(q.flt||/^permanent/i.test(w[2]))){
      const k=/^become/i.test(w[3])?/^one/i.test(w[1])?'bt1':'btA':/^is$/i.test(w[3])?'ddA':'bkA',extra=[/^another/i.test(w[1])||q.other?'oth':'',q.who==='Y'?'mine':q.who==='O'?'opp':''].filter(Boolean).join('.');
      return[k+'='+(q.flt||'Permanent').split('/').map(x=>x+(extra?'.'+extra:'')).join('/')]}}
  if(/^~ is put into your graveyard from (?:the )?battlefield$/i.test(s.trim()))return['dS'];
  if(/^a creature is put into your graveyard from (?:the )?battlefield$/i.test(s.trim()))return['dY=Creature'];
  if(/^~ enters from (?:a|your) graveyard$/i.test(s.trim()))return['e?fgy'];
  if(/^a player casts their second spell each turn$/i.test(s.trim()))return['cA2='];
  if(/^an opponent casts their second spell each turn$/i.test(s.trim()))return['cA2=opp'];
  let m0;
  if(/^the beginning of each of your postcombat main phases$/i.test(s.trim()))return['M'];
  if(/^another creature you control leaves the battlefield$/i.test(s.trim()))return['lb=Creature?oth'];
  if(/^enchanted (?:land|artifact|creature|permanent) becomes tapped$/i.test(s.trim()))return['xbt'];
  if(m0=s.trim().match(/^(?:~ or another|a) (permanent|creature) you control is turned face up$/i))return[/^p/i.test(m0[1])?'tuY':'tuY=Creature'];
  if(/^a permanent is turned face up$/i.test(s.trim()))return['tuA'];
  if(/^you turn a permanent face up$/i.test(s.trim()))return['tuY'];
  if(/^you manifest dread$/i.test(s.trim()))return['mdY'];
  if(/^~ enters or is turned face up$/i.test(s.trim()))return['e','tu'];
  if(/^~ (?:enter|attack|enter or attack)$/i.test(s.trim()))return ltrig0(s.trim().replace(/\b(enter|attack)\b/gi,'$1s'));
  const t=s.trim().replace(/ (?:the|onto the) battlefield( under your control)?/g,'$1').replace(/ for the first time each turn| during your turn$/,'').replace(/^((?:a|an|another|one or more|one or more other) .+?) you control (with(?:out)? (?:flying|haste|deathtouch|defender|lifelink|trample|menace|power \d+ or (?:less|greater)|mana value \d+ or (?:less|greater))) (attacks?|dies|die|deals? combat damage to a player)$/,'$1 $2 you control $3');let m,q;const o=/first time each turn/.test(s)?'?o1':'';
  const R=re=>m=t.match(new RegExp('^(?:'+re+')$','i')),f=(k,n,d)=>{const q=lnp(n);if(q&&!d&&q.who!=='A'){const Y={nA:'n',dA:'dY'},O={nA:'m',dA:'dO'};if(q.who==='Y'&&Y[k])k=Y[k];else if(q.who==='O'&&O[k])k=O[k];else if(q.who==='Y'&&/^(m|dO)$/.test(k)||q.who==='O'&&/^(n|dY)$/.test(k))return null}return q&&(!d||q.who===d||q.who==='A'&&d==='A')?[k+'='+(q.flt||'')+o]:null};
  /* "a creature you control with a +1/+1 counter on it attacks / dies / deals combat damage to a player": the plain trigger plus the counter filter */if(R('((?:a|an|another) creature you control) with (a \\+1/\\+1 counter|a counter|one or more counters) on it (attacks|deals combat damage to a player)')){const b=ltrig0(m[1]+' '+m[3]);return b&&b.length===1&&/^[a-zA-Z]+=Creature$/.test(b[0])?[b[0]+'.'+(m[2].includes('+1')?'p1c':'ctr')+o]:null}
  const me='(?:~|this \\w+)';if(R('(?:a|an|another) (.+?) you control with (power|toughness) (\\d+) or (less|greater) enters')){q=lnp(m[1]+' with '+m[2]+' '+m[3]+' or '+m[4]);return q&&q.who!=='O'&&!/[!:;]/.test(q.flt)?['n='+q.flt+o]:null}
  if(R(`${me} enters`))return['e'];if(R(`${me} enters or attacks`)||R(`${me} enters and whenever it attacks`))return['e','k'];if(R(`${me} enters or dies`))return['e','dS'];if(R(`${me} dies or is put into exile(?: from)?`))return['dS','exS'];if(R(`${me} is put into exile from`))return['exS'];if(R(`${me} dies`)||R(`${me} is put into a graveyard from`))return['dS'];
  if(R(`one or more \\+1/\\+1 counters are put on ${me}`))return['pcs'+o];if(R('one or more \\+1/\\+1 counters are put on (another )?(.+? you control)')){q=lnp(m[2]);if(q&&q.who!=='O'&&!/[!:;,]/.test(q.flt))return[(m[1]?'pco':'pc')+'='+(q.flt||'Permanent')]}
  if(R(`you cast ${me}`))return['cs'];if(R('you collect evidence'))return['evd'];if(R('you forage'))return['frg'];if(R(`${me} is put into a graveyard from anywhere`))return['pgs'];if(R(`you cast a spell that targets ${me}`))return['hr'];if(R(`${me} enters, if (?:it|~) was kicked`))return['e?kik'];if(R(`${me} blocks or becomes blocked by (?:a|an) (.+?)`)){q=lnp(m[1]);return q&&q.who==='A'&&/Creature/.test(q.flt)&&!/[!:;]/.test(q.flt)?['bk='+(q.flt==='Creature'?'':q.flt),'bb='+(q.flt==='Creature'?'':q.flt)]:null}if(R(`${me} blocks (?:a|an) (.+?)`)){q=lnp(m[1]);return q&&q.who==='A'&&/Creature/.test(q.flt)&&!/[!:;]/.test(q.flt)?['bk='+(q.flt==='Creature'?'':q.flt)]:null}if(R(`${me} becomes blocked by (?:a|an) (.+?)`)){q=lnp(m[1]);return q&&q.who==='A'&&/Creature/.test(q.flt)&&!/[!:;]/.test(q.flt)?['bb='+(q.flt==='Creature'?'':q.flt)]:null}if(R(`${me} blocks or becomes blocked`))return['bk','bl'];if(R(`${me} becomes tapped`))return['bt'];if(R(`${me} attacks while saddled`))return['k?sdl'];if(R(`${me} becomes the target of a spell`))return['zs'+o];if(R(`${me} becomes untapped`))return['bu'+o];if(R('you scry or surveil'))return['scr','svl'];if(R('you scry'))return['scr'];if(R('you surveil'))return['svl'+o];if(R('enchanted creature is dealt damage'))return['xdd'];if(R('enchanted land is tapped for mana'))return['xt'];if(R('you\'re dealt damage'))return['pdd'];if(R('enchanted creature becomes tapped'))return['xbt'];if(R('(?:a|an) (.+?) you control becomes blocked')){q=lnp(m[1]);return q&&q.who!=='O'&&/Creature|^[A-Z][a-z]+$/.test(q.flt)&&!/[!:;]/.test(q.flt)?['bl='+q.flt+o]:null}if(R('one or more cards leave your graveyard'))return['gl'];if(R('one or more (creature|artifact|land|enchantment) cards leave your graveyard'))return['gl='+cap1(m[1])];if(R(`a creature dealt damage by ${me} this turn dies`))return['dbd'+o];if(R(`${me} becomes the target of a spell or ability`))return['zsa'+o];if(R(`${me} becomes the target of a spell or ability an opponent controls`))return['zsa?xo'];if(R('an opponent loses life'))return['olz'];if(R(`${me} becomes the target of a spell or ability you control`))return['zsa?xy'+(o?'&o1':'')];if(R(`${me} becomes the target of a spell you control`))return['zs?xy'+(o?'&o1':'')];if(R(`${me} becomes the target of a spell an opponent controls`))return['zs?xo'];if(R(`${me} deals combat damage to a creature`))return['hcr'];if(R("the beginning of each player's draw step"))return['uA'];if(R(`${me} and at least (one|two|three|four) other creatures? attack`))return['k?na!'+(+ln(m[1])+1)];if(R(`${me} blocks`))return['bk'];if(R(`${me} becomes blocked`))return['bl'];if(R(`you cycle ${me}`)||R(`you cycle or discard ${me}`))return['y'];if(R(`${me} leaves`))return['lv'];if(R('you cast or copy an instant or sorcery spell'))return['mg'];if(R('the beginning of each combat'))return['bc','bcO'];
  if(R(`${me} attacks`))return['k'+o];if(R('a spell or ability you control counters a spell'))return['ctr'];if(R(`${me} attacks or blocks`))return['k'+o,'bk'+o];if(R(`${me} attacks and isn't blocked`))return['ubk'];if(R(`${me} attacks alone`))return['k?al'];if(R(`${me} enters and at the beginning of your upkeep`))return['e','u'];if(R(`${me} enters or deals combat damage to (?:a player|an opponent)`))return['e','h'];if(R(`${me} deals combat damage to (?:a player|an opponent) or battle`))return['h'];if(R(`${me} deals (?:combat )?damage to (?:a player|an opponent|one or more players)(?: or planeswalker)?`))return['h'];if(R(`${me} is dealt damage`))return['dd'+o];if(R(`${me} is turned face up`))return['tu'];if(R(`${me} enters or transforms into ~`))return['e','tfi'];if(R(`${me} transforms into ~`))return['tfi'];
  if(R(`${me} or another (.+?) you control enters`)){q=lnp(m[1]);return q&&['e','n='+q.flt]}if(R(`${me} or another (.+?) you control dies`)){q=lnp(m[1]);return q&&['dS','dY='+(q.flt||'Creature')]}if(R(`${me} or another creature dies`))return['dS','dA=Creature'];
  if(R('(?:a|an|another|one or more|one or more other) (.+?) (?:enters? under your control|you control enters?)'))return f('n',m[1]);
  if(R('(?:a|an|another|one or more) (.+?) (?:an opponent controls|your opponents control) enters?')||R('(?:a|an) (.+?) enters under an opponent\'s control'))return f('m',m[1]);
  if(R('(?:a|an|another) (.+?) enters'))return f('nA',m[1]);
  if(R('(?:a|an|another|one or more|one or more other) (.+?) you control (?:dies?|(?:is|are) put into (?:a|your) graveyards? from)')){q=lnp(m[1]);return q&&['dY='+(q.flt||'Creature')+o]}
  if(R('(?:a|an|another) (.+?) an opponent controls dies')){q=lnp(m[1]);return q&&['dO='+(q.flt||'Creature')+o]}
  if(R('(?:a|an|another) (.+?) is put into (a|an opponent\'s) graveyard from')){q=lnp(m[1]);return q&&q.who==='A'&&!/[!:;]/.test(q.flt)?[(m[2]==='a'?'dA=':'dO=')+(q.flt||'Creature')+o]:null}if(R('(?:a|an|another|one or more|one or more other) (.+?) (?:dies?)')){q=lnp(m[1]);return q&&[(q.who==='Y'?'dY=':q.who==='O'?'dO=':'dA=')+(q.flt||'Creature')+o]}
  if(R('you cast (?:a|an) (?:(.+?) )?spell that targets (?:a|an) (creature|permanent|creature or planeswalker)( you control)?')){const r=m[1]?f('c',m[1]+' card'):['c='];const k=`stg!${{creature:'Creature',permanent:'Permanent','creature or planeswalker':'Creature/Planeswalker'}[m[2]]}${m[3]?'!Y':''}`;return r?.length===1&&/^c=[^,;!?]*$/.test(r[0])?[r[0]+'?'+k]:null}
  if(R('you cast an instant or sorcery spell with mana value (\\d+) or (less|greater)')){const k=m[2]==='less'?'lt'+(+m[1]+1):'mv'+m[1];return['c=Instant.'+k+'/Sorcery.'+k+o]}
  if(R('you cast (?:a|an) (.+?) spell with mana value (\\d+) or less')){const r=f('c',m[1]+' card'),k='lt'+(+m[2]+1);return r?.length===1&&/^c=[^/,;!?]*$/.test(r[0])?[r[0]+(r[0]==='c='?'':'.')+k]:null}
  if(R('you cast (?:a|an) (.+?) spell with (power|mana value) (\\d+) or greater')){const r=f('c',m[1]+' card'),k=(m[2]==='power'?'pw':'mv')+m[3];return r?.length===1&&/^c=[^/,;!?]*$/.test(r[0])?[r[0]+(r[0]==='c='?'':'.')+k]:null}
  if(R('you cast (?:a|an|your) (.+?) spells?')){const w=m[1].toLowerCase();if(/^second$/.test(w)&&/each turn/.test(s))return['c2='];if(/first|second|third|from|with x/.test(w))return null;return f('c',m[1]+' card')}if(R('you cast a spell with mana value (\\d+) or greater'))return['c=mv'+m[1]];if(R('you cast a spell'))return['c='+o];if(R('you cast your second spell each turn'))return['c2='];
  if(R('an opponent casts (?:a|an) (.+?) spell'))return f('C',m[1]+' card');if(R('an opponent casts a spell with the chosen name'))return['C=nmd'];if(R('an opponent casts a spell'))return['C='];if(R('a player casts a spell'))return['cA='];if(R('(a player|an opponent|you) casts? a spell with mana value (\\d+) or (less|greater)')){const n=+m[2],k={'a player':'cA','an opponent':'C',you:'c'}[m[1]];return[k+'='+(m[3]==='less'?'lt'+(n+1):'mv'+n)]}if(R('a player casts (?:a|an) (.+?) spell'))return f('cA',m[1]+' card');
  {const w=attackedTrig(t,s);if(w)return w}
  if(R('you attack(?: with one or more creatures)?'))return['k2'];if(R('you attack with (two|three|four|five) or more creatures'))return['k2?na!'+ln(m[1])];if(R('(?:a|an) (.+?) you control attacks alone')){q=lnp(m[1]);return q&&q.who!=='O'&&!/[!:;?]/.test(q.flt)?['k='+q.flt+'?al']:null}if(R('(?:a|an|another|one or more|one or more other) (.+?) you control attacks?')){q=lnp(m[1]);return q&&[/one or more/i.test(t)?(q.flt==='Creature'?'k2':'k2='+q.flt):'k='+q.flt+o]}
  if(R('(?:a|one or more) (.+?) you control deals? combat damage to (?:a player|an opponent)')){q=lnp(m[1]);return q&&['H='+q.flt]}
  if(R(`${me} becomes monstrous`))return['mo'];if(R('(?:you put )?one or more \\+1\\/\\+1 counters(?: are put)? on (.+)')){const w=m[1];if(/^(~|it)$/.test(w))return null;const o2=/^another/i.test(w);q=lnp(w);return q&&[(o2?'pco=':'pc=')+(q.flt==='caepl'?'':q.flt)+o]}
  if(R('you roll one or more dice'))return['rl'+o];if(R('you roll a die'))return['rle'+o];if(R('you roll a (\\d+)(?: or (higher|greater|more|\\d+))?(?: on a die)?'))return['rle?roll!'+m[1]+(!m[2]?'!'+m[1]:/\d/.test(m[2])?'!'+m[2]:'')+(o?o.replace('?','&'):'')];
  if(R('you win a coin flip'))return['fw'+o];if(R('you lose a coin flip'))return['fl'+o];if(R('a player wins a coin flip'))return['fwA'+o];if(R('a player loses a coin flip'))return['flA'+o];if(R('you clash and win|you win a clash'))return['cw'+o];if(R('you clash'))return['clh'+o];
  if(R('you gain life'))return['lg'+o];if(R('you lose life'))return['ll'+o];if(R('you sacrifice (?:a|an|another|one or more) (.+)')){q=lnp(m[1]);return q&&['X='+q.flt+o]}
  if(R('you draw a card'))return['wd'+o];if(R('you draw your second card each turn'))return['w2'];if(R('an opponent draws a card( except the first one they draw in each of their draw steps)?'))return[m[1]?'wO?nfd':'wO'];if(R('you draw a card except the first one you draw in each of your draw steps'))return['wd?nfd'];if(R('you discard (?:a|one or more) cards?'))return['wx'+o];if(R('an opponent discards a card'))return['wxO'+o];if(R('(you|an opponent) discards? an? (.+?) card')&&(q=lnp(m[2].replace(/^noncreature, nonland$/i,'noncreature nonland')+' card'))&&!q.other&&!/[!:;,?@~#&]/.test(q.flt))return[(/^you/i.test(m[1])?'wx=':'wxO=')+(q.flt.replace(/\.?\bCard\b/g,'').replace(/^\./,'')||'Card')+o];if(R('you cast a spell during an opponent\'s turn'))return['c=?^my'];if(R(`${me} enters or leaves`))return['e','lv'];
  if(R('(equipped|enchanted) creature attacks'))return['xk'];if(R('(equipped|enchanted) creature dies'))return['xd'];if(R('enchanted (?:land|artifact|permanent|enchantment|forest|island|mountain|plains|swamp) is put into a graveyard'))return['xd'];if(R('(equipped|enchanted) creature deals combat damage to (?:a player|(an opponent))'))return['xh'+(m[2]?'?xo':'')];if(R('(?:equipped|enchanted) creature deals damage to (?:a player|(an opponent))'))return['xhp'+(m[1]?'?xo':'')];/* no matter what is damaged (request 263) */if(R('(?:equipped|enchanted) creature deals (combat )?damage'))return[m[1]?'xhc':'xha'];if(R(`${me} deals (combat )?damage`))return[m[1]?'hdc':'hda'];
  if(R("the beginning of (?:your|each of your) upkeeps?"))return['u'];if(R("the beginning of your draw step"))return['dr'];if(R("the beginning of each (?:player's )?draw step"))return['drA'];if(R("the beginning of each (?:opponent's|other player's) draw step"))return['drO'];if(R("the beginning of enchanted player's draw step"))return['xdr'];/* the first main phase has its own event: mana added at upkeep would empty before it */if(R("the beginning of your (?:precombat main phase|first main phase)"))return['f1'];if(R('the beginning of each (?:player\'s )?upkeep'))return['uA'];if(R("the beginning of each opponent's upkeep"))return['uO'];
  if(R('the beginning of your end step'))return['z'];if(R('the beginning of (?:the upkeep of enchanted (?:creature|artifact|enchantment|permanent|land)\'s controller|enchanted player\'s upkeep)'))return['xu'];if(R('you cycle (?:a|another) card'))return['cy'+o];if(R('a player cycles a card'))return['cyA'];if(R('you cycle or discard (?:a|another) card'))return['wx'];if(R('the beginning of (?:each|the) (?:player\'s )?end step'))return['zA'];if(R("the beginning of each opponent's end step"))return['zO'];if(R('the beginning of combat on your turn'))return['bc'];if(R('the beginning of your (?:postcombat|second) main phase'))return['M'];
  return null}
const SPL=/\b(Instant|Sorcery)\b/;
// learn a card. d: {n, cost, t, pt, o}. Returns {kw, fx, mana, un, ab}
// tokens and emblems whose abilities stand in quotation marks: the quoted text is read like a card of its own (request 170).
// The phrase "a green Ooze creature token with "…"" becomes "a tokspecX token", the emblem "an emblem emblspecX", and the
// placeholder leads back to the token description with its rules, see tokIx in src/engine/cards.js.
const QSPEC=[];
function quoteSpec(w){const k=[...w.replace(/^(?:tok|embl|gt)spec/,'')].reduce((a,c)=>a*26+c.charCodeAt(0)-96,0)-1;return QSPEC[k]}
function quoteKey(spec){
  let k=QSPEC.indexOf(spec);if(k<0)k=QSPEC.push(spec)-1;
  let s='';for(k++;k>0;k=Math.floor((k-1)/26))s=String.fromCharCode(97+(k-1)%26)+s;
  return s;
}
const TKW='equip \\{\\d+\\}|crew \\d+|ward \\{\\d+\\}|toxic \\d+|flying|haste|trample|vigilance|reach|menace|deathtouch|lifelink|defender|indestructible|hexproof|first strike|double strike|prowess|flash|shroud|infect|wither|changeling|banding';
// the list after "with": keywords and quoted abilities in any order. Returns the lines and how much text was read, or null.
function quoteList(t){
  const L=[];let p=0,q=0,end='';
  for(;;){
    const r=t.slice(p),j=r.match(/^(?:,? and |, | )/),s=j?r.slice(j[0].length):r;
    if(L.length&&!j)break;
    let m;
    if(m=s.match(/^"([^"]+)"/)){
      if(L.length&&end==='.')break;
      const x=m[1].trim(),z=x.slice(-1);L.push(/[.,]$/.test(x)?x.slice(0,-1)+(/^(?:equip|crew)\b/i.test(x)?'':'.'):x+(/['"]$/.test(x)?'':'.'));
      q=1;end=z==='.'&&!/^,? and /.test(s.slice(m[0].length))?'.':'';
    }else if(m=s.match(new RegExp('^(?:'+TKW+')(?=[ ,.\\n]|$)','i'))){L.push(cap1(m[0]).replace(/^(\S+)(.*)$/,(w,a,b)=>a+b.toLowerCase().replace(/\{./g,y=>y.toUpperCase())));end=''}
    else break;
    p+=(j?j[0].length:0)+m[0].length;
  }
  return q?{L,n:p,end}:null;
}
function quoteRules(n,t,pt,col,L){
  // a quotation inside the quotation stands in single quotes
  const o=L.join('\n').replace(/\b(ha(?:ve|s)|with|and) '((?:[^']|'(?=[a-z]))+)'/g,'$1 "$2"').replace(/\bthis emblem\b/gi,x=>x[0]==='T'?'This permanent':'this permanent');
  const r=learn({n,t:t.replace(/^Token /,''),o,pt,cost:''});
  // x: a cost the reader only half understood, e.g. sacrificing the attachment; emblems have no activated abilities on the table
  if(r.un.length||r.fx.some(x=>/^[agqyL]/.test(x)&&(t==='Emblem'||/^[^:|]*\|[^:;&?~]*x/.test(x))||/^N:ga,.*[agq][^:|,]*\|[^:&?~,]*x[^:,]*:/.test(x)||/(^|:|~)!*\?,/.test(x)||/[‚¶¤¦\t]/.test(x)))return null;
  const fx=textRules(o,r.fx.map(halfRule)),kw=textKeywords(o,r.kw);
  if(fx.some(x=>x.includes('defp')&&t==='Emblem'))return null;
  return{kw,rx:rxEnc([...(r.mana?['mana='+r.mana]:[]),...fx].join(';'))};
}
function readQuotes(d){
  const nm=d.n.replace(/^A-/,'');let bad=false;
  let o=(d.o||'').replace(/\r/g,'').replace(/\\n/g,'\n').replace(/[’]/g,"'").replace(/[“”]/g,'"');
  PASSING.lastIndex=0;if(!/\btokens?\b[^"\n]*"|emblem with "/.test(o)&&!PASSING.test(o)&&!/[Uu]ntil your next turn|for the rest of the game/.test(o))return null;
  o=o.replace(/ ?\([^)]*\)/g,'');
  const selfName=L=>L.some(x=>x.includes(nm)||nm.includes(',')&&x.includes(nm.split(',')[0]));
  const RE=/\b([Cc]reates? )(?:([A-Z][^".\n]*?), (?=a legendary ))?((?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|X|that many|a number of|\d+) (?:tapped )?)((?:(?!\btokens?\b)[^".\n])*?) (tokens?)(?: named ([^".\n]+?))?(?: with |(\. (?:It has|They have|Those creatures have|Those tokens have|The token has|That token has) ))(?=[^".\n]*")/g;
  let out='',at=0,m,hit=0;
  while(m=RE.exec(o)){
    const from=m.index,start=RE.lastIndex,desc=m[4],l=quoteList(o.slice(start));
    if(!l||/\bcop(?:y|ies)\b/.test(desc)){continue}
    let ds=desc,pt='';const q=ds.match(/^(legendary )?(\d+\/\d+) (.*)$/);if(q){ds=(q[1]||'')+q[3];pt=q[2]}
    const all=(m[6]||'').match(/^(.*?)( that(?:'s| are) all colors)?$/),col=all[2]?'WUBRG':lcols(ds),W=ds.replace(/\b(?:white|blue|black|red|green|colorless|and)\b,?/g,' ').trim().split(/\s+/).filter(Boolean),ty=[],sub=[];let leg='',snow='';
    for(const w of W){const k=w.toLowerCase();if(k==='legendary')leg='Legendary ';else if(k==='snow')snow='Snow ';else if(/^(?:artifact|creature|enchantment|land)$/.test(k))ty.push(cap1(k));else if(/^[A-Z]/.test(w)||k==='equipment')sub.push(cap1(w));else{ty.length=0;break}}
    if(!ty.length||sub.includes('Aura'))continue;
    const order=['Artifact','Enchantment','Land','Creature'].filter(x=>ty.includes(x)),t='Token '+leg+snow+[...order,...sub].join(' '),n=m[2]||all[1]||sub.join(' ')||null;
    if(!n||/[~{},;@:]| that('s| are) /.test(n))continue;
    // tokens the engine knows by name keep their entry, if the quoted text is the usual one
    const KT={'Eldrazi Spawn':['0/1',/^Sacrifice this (?:creature|token): Add \{C\}\.?$/],'Eldrazi Scion':['1/1',/^Sacrifice this (?:creature|token): Add \{C\}\.?$/],'Phyrexian Mite':['1/1',/^(?:toxic 1|This (?:creature|token) can't block\.?)$/i],Pilot:['1/1',/^This (?:creature|token) crews Vehicles as though its power were 2 greater\.?$/]}[n];
    if(KT&&(n!=='Pilot'||KT[1].test(l.L.join('\n')))){
      if(pt!==KT[0]||col||!l.L.every(x=>KT[1].test(x)))continue;
      out+=o.slice(at,from)+m[1]+m[3]+'tokspec'+quoteKey(String({'Eldrazi Spawn':9,'Eldrazi Scion':16,'Phyrexian Mite':106,Pilot:98}[n]))+' '+m[5]+(l.end&&/^(?:\s|$)/.test(o.slice(start+l.n))?'.':'');at=start+l.n;RE.lastIndex=at;hit=1;continue}
    const cr=ty.includes('Creature'),own=l.L.some(x=>/power and toughness are each equal|power is equal to/i.test(x));
    if(cr&&!pt&&!own)continue;
    if(selfName(l.L))continue;
    const r=quoteRules(m[2]||all[1]?n:'(unnamed)',t,cr?pt||'*/*':sub.includes('Vehicle')?pt:'',col,l.L);if(!r)continue;
    if(sub.includes('Vehicle')&&!pt)continue;
    out+=o.slice(at,from)+m[1]+m[3]+'tokspec'+quoteKey('{'+[n,cr?pt||'*/*':pt,col,r.kw,t,...(r.rx&&rxDec(r.rx)!==TFX[n]?[r.rx]:[])].join('~'))+' '+m[5]+(l.end&&/^(?:\s|$)/.test(o.slice(start+l.n))?'.':'');
    at=start+l.n;RE.lastIndex=at;hit=1;
  }
  o=out+o.slice(at);
  o=o.replace(/\ban emblem with (?=")/g,(w,i,all)=>w+'\u0001');
  for(let i;(i=o.indexOf('an emblem with \u0001'))>=0;){
    const rest=o.slice(i+16),l=quoteList(rest),pw=nm.split(',')[0].replace(/ (?:of|the) .*$/,''),r=l&&!selfName(l.L)?quoteRules('Emblem '+pw,'Emblem','','',l.L):null;
    if(!r||r.kw){o=o.slice(0,i+15)+rest;continue}
    o=o.slice(0,i)+'an emblem emblspec'+quoteKey('{'+['Emblem '+pw,'','','','Emblem',r.rx].join('~'))+(l.end?'.':'')+rest.slice(l.n);hit=1;
  }
  {const x=passingQuotes(o,nm,d);if(x!=null){o=x;hit=1}}
  return hit?o:null;
}
// Triggers of a spell or ability for a while (emb with a third argument): "Until end of turn, whenever A, B", "Whenever A
// this turn, B", "When you next cast A this turn, B" become "you get an emblem emblspecX until …". What follows in the same
// paragraph belongs to the trigger. A trigger about a certain permanent (that creature, ~) is left alone.
const PASSING=/\b(?:[Uu]ntil (end of turn|your next turn|the end of your next turn), (whenever|when) |([Ww]henever) (?=[^,.\n]*? this turn, )|[Tt]his turn, (whenever|when) |(When) you (?=next cast |cast your next ))/g;
const PASSRULE="you may cast (?:[a-z]+ (?:and [a-z]+ )?)?spells as though they had flash|[Yy]ou have no maximum hand size|creatures can't attack you(?: or planeswalkers you control)?(?: unless their controller pays \\{\\d\\} for each of those creatures)?";
function passingQuotes(o,nm,d){
  const spell=/\b(?:Instant|Sorcery)\b/.test(d.t||'');
  let hit=0;
  /* rules for you alone (request 265): "Until your next turn, you may cast sorcery spells as though they had flash", "You have no maximum
     hand size for the rest of the game". The emblem carries the static ability; what else the sentence says stays outside. */
  o=o.replace(new RegExp('(^|[.\\n:,\u2014] ?)([Uu]ntil (your next turn|end of turn), )('+PASSRULE+')(?=\\.)','gm'),(w,a,b,u,r)=>rule(a,r,u)??w)
    .replace(new RegExp('(^|[.\\n:,\u2014] ?|, and )('+PASSRULE+') (until your next turn|for the rest of the game)(?=\\.)','gm'),(w,a,r,u)=>rule(a,r,u.replace('until ',''))??w);
  function rule(a,r,u){
    const T=r[0].toUpperCase()+r.slice(1)+'.',q=quoteRules('Emblem '+nm.split(',')[0].replace(/ (?:of|the) .*$/,''),'Emblem','','',[T]);
    if(!q||q.kw||!q.rx||!/^N:(?:fls,[^;]*|M|ncat,Creature(?:,p)?|atx,\d+(?:,,w)?)$/.test(rxDec(q.rx)))return null;
    hit=1;
    return a+(!a||/[.\n:\u2014] ?$/.test(a)?'You':'you')+' get an emblem emblspec'+quoteKey('{'+['Effect of '+nm.split(',')[0].replace(/[~{};@:]/g,''),'','','','Emblem',q.rx].join('~'))+(/rest/.test(u)?'':' for '+(u==='end of turn'?'now':'long'));
  }
  o=o.split('\n').map(line=>{
    PASSING.lastIndex=0;const m=PASSING.exec(line);if(!m)return line;
    // at the start of a paragraph a permanent's own triggered ability begins
    if(!spell&&!line.slice(0,m.index).trim()||/["\u0001]/.test(line))return line;
    const head=line.slice(0,m.index);if(/[^.:\u2014,]$/.test(head.trim()))return line;
    if(/(?:\b(?:if|when|whenever|at the beginning)\b[^.:]*,\s*)$/i.test(head)&&spell)return line;
    let until=m[1]==='your next turn'?'u':m[1]==='the end of your next turn'?'n':'t',rest=line.slice(m.index+m[0].length),T;
    if(m[5]){
      const q=rest.match(/^(?:next cast (an?) (.+?)|cast your next (.+?)) this turn, (.+)$/);if(!q)return line;
      T='Whenever you cast '+(q[1]?q[1]+' '+q[2]:(/^[aeiou]/i.test(q[3])?'an ':'a ')+q[3])+', '+q[4];until='t1';
    }else{
      if(m[3]){const k=rest.replace(/^([^,.]*?) this turn, /,'$1, ');if(k===rest)return line;rest=k}
      if((m[2]||m[4])==='when')until+='1';
      T='Whenever '+rest;
    }
    // "Target creature you control gets +2/+2 …. Whenever that creature attacks this turn, …": bound to that target (wtg)
    let bound=0;
    if(/^Whenever (?:that creature|it) /.test(T)&&/(?:^|[ (])target creature you control\b/i.test(head)&&(head.match(/\btarget\b/gi)||[]).length===1){bound=1;T=T.replace(/^Whenever (?:that creature|it) /,'Whenever a creature you control ')}
    const cond=T.slice(0,T.indexOf(', '));
    if(T.includes(nm)||nm.includes(',')&&T.includes(nm.split(',')[0])||T.includes('~')||/\bthis (?!turn|way|ability)/i.test(T)||/\b(?:that|the chosen|those|it|the exiled)\b/i.test(cond))return line;
    const r=quoteRules('Emblem '+nm.split(',')[0].replace(/ (?:of|the) .*$/,''),'Emblem','','',[T]);
    if(!r||r.kw||!r.rx||rxDec(r.rx).split(';').some(x=>/^N[:=]/.test(x)))return line;
    // like merge.js for whole cards: every creature on its own, and what is only allowed stays a choice
    let rx=rxDec(r.rx);
    if(/\ban? [^,]*\bdeals combat damage to (?:a player|an opponent)/.test(cond))rx=rx.replace(/(^|;)H=/g,'$1Hc=');
    if(/^[^.]*?, you may (?!cast|play|choose|have|pay|look|discard|sacrifice)/.test(T)&&/^[^:;~]*:[^;]*$/.test(rx))rx=rx.replace(':','~|:');
    if(bound){rx=rx.split(';').map(x=>x.replace(/^(H|Hc|k|bl|dY|hW|dd|pc)=Creature(?=[?~:])/,'$1=wtg'));if(rx.some(x=>!/^[A-Za-z]+=wtg[?~:]/.test(x)))return line;rx=rx.join(';')}
    hit=1;
    return head+(head.trim()&&!/[,]\s*$/.test(head)?'You':'you')+' get an emblem emblspec'+quoteKey('{'+['Effect of '+nm.split(',')[0].replace(/[~{};@:]/g,''),'','','','Emblem',rxEnc(rx)].join('~'))+' for '+{t:'now',t1:'once',u:'long',u1:'longonce',n:'longer',n1:'longeronce'}[until]+(bound?' on it':'')+'.';
  }).join('\n');
  return hit?o:null;
}
// "half their life, rounded up": read as a number that doesn't occur otherwise, then written as an amount that is counted for each player (each:…)
// Class cards: every level is read like a card of its own, its rules then need that level (lv!N). "When this Class becomes level N" is the trigger luN.
// Statics count only when the engine asks for their condition; anything else stays open.
function learnClass(d){
  const S=[{n:1,L:[]}];
  for(const l of (d.o||'').split(/\\n|\n/)){
    const m=l.trim().match(/^((?:\{[^}]+\})+): Level (\d)\.?$/);
    if(m)S.push({n:+m[2],c:lcost(m[1]),L:[]});
    else if(l.trim()&&!/^\(Gain the next level/.test(l))S.at(-1).L.push(l.replace(/\bthis Class\b/g,'~').replace(/\bThis Class\b/g,'~'));
  }
  if(S.length<2)return null;
  const R={fx:[],un:[],ab:[],kw:'',mana:''};
  for(const s of S){
    if(s.c!=null){const f=`a${s.c}|v${s.n-1}:lvu`;R.fx.push(f);R.ab.push({tr:['a'+s.c+'|v'+(s.n-1)],fx:[f],ok:1,txt:'Level '+s.n})}
    const up=new RegExp('^When ~ becomes level '+s.n+', '),r=learn({...d,cls:1,o:s.L.map(l=>l.replace(up,'When ~ enters, ')).join('\n')});
    if(s.n===1){R.fx.push(...r.fx);R.un.push(...r.un);R.ab.push(...r.ab);R.kw+=r.kw||'';R.mana=r.mana||'';continue}
    const need=x=>{
      if(/^e[:?~]/.test(x))return 'lu'+s.n+x.slice(1);
      const m=x.match(/^([^:?~]*)(\?[^:~]*)?([:~].*)$/);
      if(!m||m[2]?.startsWith('?>')||/^N/.test(x)&&!/^N[^:]*:(?:N|c|sd|xl|wa|dbl|ga|gt|ltop|fcs|tp|fls)(?:,|$)/.test(x))return null;
      return m[1]+'?lv!'+s.n+(m[2]?'&'+m[2].slice(1):'')+m[3];
    };
    const fx=r.fx.map(need);
    if(r.kw||r.mana||r.un.length||fx.some(x=>!x)){R.fx.push(...fx.filter(Boolean));R.un.push(...(r.un.length?r.un.map(t=>t.replace(/^When ~ enters, /,'When ~ becomes level '+s.n+', ')):s.L));R.ab.push(...r.ab.map(a=>({...a,ok:0})));continue}
    R.fx.push(...fx);R.ab.push(...r.ab.map(a=>({...a,fx:a.fx?.map(need),tr:a.tr.map(t=>t==='e'?'lu'+s.n:t)})));
  }
  return R;
}
let HALVES=[]; // the amounts of the card being read, also for the abilities quoted in it
const halfRule=x=>/717\d (?:life|cards|creatures|permanents|lands|damage)/.test(x)?x:x.replace(/(^|[,:])717(\d)(?=,|$)/g,(m,a,k)=>HALVES[k-1]?a+HALVES[k-1][0]:m);
function learnHalves(d){
  const all=/\. Round (up|down) each time\./.exec(d.o||''),used=[];
  const o=(d.o||'').replace(/\. Round (?:up|down) each time\./,'.').replace(/(deals combat damage to a player, )they lose (?=half )/g,'$1that player loses ').replace(/\bdraws cards equal to half the number of cards in their library/g,'draws half their library').replace(/\b(loses?|mills?|discards?|sacrifices?|draws) half (?:(their|your) (life|library)|the (cards) in their hand|the (creatures|permanents|lands) they control)(?: of their choice)?(?:, rounded (up|down))?|deals damage to (each player|each opponent|that player) equal to half that player's life total, rounded (up|down)/g,(w,verb,own,what,hand,kind,r1,who,r2)=>{
    const r=r1||r2||all?.[1];if(!r)return w;
    const code='each:'+(who||what==='life'?'lifeTotal':what==='library'?'lsz':hand?'hn':'n'+kind[0].toUpperCase()+kind.slice(1,-1))+(r==='up'?'+1':'')+'*.5',n=7170+used.push([code,w]);
    if(who)return`deals ${n} damage to ${who}`;
    return`${verb} ${n} ${what==='life'?'life':what==='library'||hand?'cards':kind}`;
  });
  if(!used.length)return null;
  const before=HALVES;HALVES=used;
  let r;try{r=learn({...d,o})}finally{HALVES=before}
  const text=x=>x.replace(/(?:loses?|mills?|discards?|sacrifices?|draws|deals) 717(\d)(?: life| cards| creatures| permanents| lands| damage to (?:each player|each opponent|that player))/g,(m,k)=>used[k-1]?.[1]??m);
  const rule=x=>/717\d (?:life|cards|creatures|permanents|lands|damage)/.test(x)?text(x).replace(/, rounded/g,'‚ rounded'):x.replace(/(^|[,:])717(\d)(?=,|$)/g,(m,a,k)=>used[k-1]?a+used[k-1][0]:m);
  return{...r,fx:r.fx.map(rule),un:r.un.map(text),ab:r.ab.map(x=>({...x,fx:x.fx?.map(rule),txt:x.txt&&text(x.txt)}))};
}
// Triggered abilities that a permanent gives to others (N:gt) or until end of turn (gxt): the quoted ability becomes the word
// "gtspecX", so that the rest of the sentence reads as usual. Only used when the plain reading leaves something open.
const GRANTQ=/\b(?:has|have|gains?|and) "((?:When|Whenever|At) [^"]+)"/;
function grantRule(q,names){
  if(names.some(n=>q.includes(n)))return null; // its own name inside the quotation means the card that grants it
  const o=q.replace(/[.,]?$/,'.').replace(/'((?:When|Whenever|At|\{)[^']+)'/g,'"$1"'),r=learn({n:'Granted Ability',t:'Creature',cost:'',pt:'1/1',o,gt:1});
  r.fx=textRules(o,r.fx);
  if(r.un.length||r.kw||r.mana||!r.fx.length)return null;
  // read where they happen, not through trigRules: cast triggers of the card itself, tapping for mana, graveyard arrivals, chapters
  if(r.fx.some(x=>!/^[A-Za-z][A-Za-z0-9]*[=?~:]/.test(x)||/^(?:[SNaqgGLyo]|cs|tm|ul|pg|lgE|msp|C\d)/.test(x)||/[@;]|:!|:\?|:mo?x|\bqc\b|inGY|:bre/.test(x)))return null;
  // tm is the mana value of the card in the event; an upkeep trigger has none (Tavern Brawler means the exiled card)
  if(r.fx.some(x=>/,-?tm\b/.test(x)&&/^[uz]/.test(x)))return null;
  return r.fx.map(x=>x.replace(/([?&])o1(?:!\d)?(?=[&~:])/,'$1o1!9').replace(/,/g,'@')).join(';');
}
function readGrants(d){
  const nm=d.n.replace(/^A-/,''),names=[nm,...(nm.includes(',')?[nm.split(',')[0]]:[])];let hit=0;
  const o=(d.o||'').replace(/\r/g,'').replace(/\\n/g,'\n').replace(/[’]/g,"'").replace(/[“”]/g,'"').replace(/ ?\([^)]*\)/g,'')
    .replace(/\b(has|have|gains?|and) "((?:When|Whenever|At) [^"]+)"( until end of turn)?(?=(\.| |,|\n|$))/g,(w,v,q,u,z)=>{
      const x=grantRule(q,names);if(!x)return w;
      hit=1;return`${v} gtspec${quoteKey(x)}${u||''}${!u&&/\.$/.test(q)&&(z===''||z==='\n'||z===' ')?'.':''}`});
  return hit?o:null;
}
// "SUBJECT gets +1/+1, has flying and gtspecX" → the sentence without the granted abilities, and those abilities
function takeGrants(s){
  const G=[];let t=s,m;
  while(m=t.match(/^(.*?)(?:,? and|,)? (?:(has|have|gains?) )?gtspec([a-z]+)$/)){
    G.unshift(...quoteSpec('gtspec'+m[3]).split(';'));t=m[1];
    if(m[2]&&!/ (?:has|have|gets?|gains?) /.test(t))return{G,subj:t,base:''};
  }
  if(!G.length||/gtspec/.test(t))return null;
  const b=t.match(/^(.+?) (?:has|have|gets?|gains?) /);
  return b?{G,subj:b[1],base:t}:null;
}
// a permanent rule: "Equipped creature …", "All Slivers …", "Commander creatures you own …", "Creatures you control …"
function lgrantS(s,d){
  const g=takeGrants(s);if(!g)return null;
  let F='',tail='',m;const w=g.subj;
  if(m=w.match(/^(Enchanted|Equipped) (?:creature|land|permanent|artifact)$/)){if(!(m[1]==='Enchanted'?/Aura/:/Equipment/).test(d?.t||''))return null;F='X'}
  else if(/^Commander creatures you own$/i.test(w))tail=',,C';
  else{
    const all=w.match(/^(All|Each) (.+)$/i),q=lnp(all&&!/ you control$/.test(w)?all[2]:w);
    if(!q||/target|named/i.test(w)||q.who==='O'||/[!:;,@#]/.test(q.flt)||q.who!=='Y'&&!/^(?:All|Each|Other|[A-Z][a-z]+s$)/.test(w))return null;
    F=q.flt||'Permanent';tail=q.who==='Y'?(q.other?',o':''):`,${q.other?'o':''},A`;
  }
  let fx=[];
  if(g.base){const r=lstat(g.base+'.',d);if(!r?.fx||r.kw||r.un?.length)return null;fx=r.fx}
  return{fx:[...fx,...g.G.map(x=>`N:gt,${F},${x}${tail}`)]};
}
// until end of turn: the target of the sentence (Z), ~ itself (S) or your creatures (Y)
function lgrantE(s,X){
  s=s.trim().replace(/\s*\.$/,'').replace(/^(?:then|and|also) /i,'');
  const m=s.match(/^until end of turn, (.+)$/i)||s.match(/^(.+) until end of turn$/i);if(!m)return null;
  const g=takeGrants(m[1]);if(!g)return null;
  const w=g.subj,all=!/target/i.test(w)&&!/^(?:~|this creature)$/i.test(w),q=all?lnp(w):null;
  if(all&&(!q||q.who!=='Y'||q.other||!/ you control$/.test(w)||/[!:;,@#]/.test(q.flt)))return null;
  const who=all?'Y':/target/i.test(w)?'Z':'S';let fx=[];
  if(g.base||who==='Z'){
    fx=lcl0((g.base||w+' gets +0/+0')+' until end of turn',X);
    if(!fx||fx.length!==1||who==='Z'&&(!/^p,/.test(fx[0])||fx[0].split(',')[5]))return null;
  }
  return[...fx,...g.G.map(x=>`gxt,${who},${x}${all&&q.flt!=='Creature'?','+q.flt:''}`)];
}
function learn(d){
  STRIVE=/more to cast for each target beyond the first/.test(d.o||'')?'s':'';
  LXC=/X/.test(d.cost||'')&&!/where X is/.test(d.o||'');
  LINKED=/exiled (?:with|cards)\b|repeat this process/i.test(d.o||''); // later abilities ask for the exiled cards
  {const w=(d.o||'').replace(/Whenever (?:~|this creature|[^.\n]{0,40}?) becomes the target of a spell or ability an opponent controls, counter that spell or ability unless its controller pays (\{\d+\}|\d+ life)\./,(x,c)=>/ (?:or another|you control) /.test(x.split(', counter')[0].replace(/an opponent controls/,''))||!(/^Whenever (?:~|this creature)/.test(x)||d.n&&x.startsWith('Whenever '+d.n+' becomes'))?x:/life/.test(c)?'Ward\u2014Pay '+c+'.':'Ward '+c);if(w!==d.o)d={...d,o:w}}
  if(!d.gt&&!d.scoped&&GRANTQ.test((d.o||'').replace(/[“”]/g,'"'))){
    const r=learn({...d,gt:1});if(!r.un.length)return r;
    const o=readGrants(d),g=o&&learn({...d,o,gt:1});
    return g&&!g.un.some(x=>/gtspec/.test(x))&&!g.fx.some(x=>/gtspec/.test(x))&&g.un.length<r.un.length?g:r;
  }
  if(/\bClass\b/.test(d.t||'')&&!d.cls){const c=learnClass(d);if(c)return c}
  if(/\bhalf\b/.test(d.o||'')){const h=learnHalves(d);if(h)return h}
  if(!d.zones&&/\bcard named |library and\/or graveyard/.test(d.o||'')){
    const nm=d.n.replace(/^A-/,''),o=bothZones(namedCards(d.o.replace(/\\n/g,'\n').split('card named '+nm).join('card named ~')));
    if(o!==d.o){const r=learn({...d,o,zones:1});r.fx=r.fx.map(x=>x.replace(/^([^:]*:!*)R,1,h,(.*nm_.*)$/,'$1U,h,1,$2'));if(r.fx.every(x=>!/:!*R,.*nm_/.test(x))&&!/namedspec|both zones/.test(JSON.stringify([r.fx,r.un])))return r;return learn({...d,zones:1})}
  }
  if(!d.plain){const o=readQuotes(d);if(o){const r=learn({...d,o,plain:1});if(!r.un.some(x=>/(?:tok|embl)spec/.test(x))&&!r.fx.some(x=>/(?:tok|embl)spec/.test(x)))return r}}
  /* an Alchemy rebalance (A-Name) calls itself by the plain name */const nm=d.n.replace(/^A-/,'');
  const sh=nm.split(',')[0].replace(/ (?:of|the) .*/,m=>d.t.includes('Legendary')&&d.n.includes(',')?m:m),esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');let o=(d.o||'').replace(/\r/g,'').replace(/\\n/g,'\n');
  /* inside an ability that an Aura or Equipment grants, its own name means the attachment, "this creature" the one that has the ability */if(/Aura|Equipment/.test(d.t))o=o.replace(/((?:Enchanted|Equipped) (?:creature|land|permanent|artifact)[^"\n]*)((?:"[^"\n]*"[^"\n]*)+)/gi,(m,a,b)=>a+b.replace(/"[^"]*"/g,q=>q.split(nm).join(LGA).replace(/this (?:Equipment|Aura)\b/g,LGA)));
  o=o.split(nm).join('~');if(nm.includes(','))o=o.split(nm.replace(/,/g,'')).join('~');o=o.replace(/\b([Cc]reature) (spells?|cards?)( you cast)? of the chosen type/g,(m,a,b,c)=>`chosentype ${a.toLowerCase()} ${b}${c||''}`);if(nm.includes(',')&&sh.length>3)o=o.replace(new RegExp('\\b'+esc(sh)+'\\b','g'),'~');else if(d.t.includes('Legendary')){const f=nm.split(' ')[0];if(f.length>3&&!/^(The|When|Each|This)$/.test(f)&&!(/Creature/.test(d.t)&&d.t.split(' ').includes(f)))o=o.replace(new RegExp('\\b'+esc(f)+'\\b','g'),'~')}
  /* exploit: "When ~ exploits a creature, X" is "When ~ enters, you may sacrifice a creature. If you do, X" */if(/(^|\n)When ~ exploits a creature, /.test(o)&&/(^|\n)Exploit\b/.test(o))o=o.replace(/(^|\n)Exploit(?: \([^)]*\))?(?=\n|$)/,'').replace(/^\n/,'').replace(/(^|\n)When ~ exploits a creature, /,'$1When ~ enters, you may sacrifice a creature. If you do, ');
  const inGy=x=>x.replace(/, if ~ is in your graveyard, ((?:you may [^.\n]+?\. If you do, |you may )?)return (?:~|it) to (your hand|the battlefield(?: tapped)?)\./g,', $1return ~ from your graveyard to $2.') // the engine's bre works from the graveyard only
    .replace(/(^|\n)Whenever one or more ((?:[a-z]+(?: or [a-z]+)? )?)cards are put into your graveyard from anywhere(?: for the first time each turn, ([^\n]+)|, ([^\n]+?) This ability triggers only once each turn\.)/g,(m,a,k,x,y)=>`${a}Whenever ${/^[aeiou]/.test(k)?'an':'a'} ${k}card is put into your graveyard from anywhere for the first time each turn, ${x||y}`); // once a turn: one card or several are the same
  o=inGy(o);
  o=o.replace(/Whenever ~ becomes blocked, it gets ([+-]\d+\/[+-]\d+) until end of turn for each creature blocking it\./g,'Whenever ~ becomes blocked by a creature, ~ gets $1 until end of turn.'); // one trigger per blocker
  o=o.replace(/(When ~ is put into a graveyard from anywhere, )its owner shuffles their graveyard into their library/g,'$1shuffle your graveyard into your library').replace(/(When ~ is put into a graveyard from anywhere, )shuffle it into/g,'$1shuffle ~ into');
  o=o.replace(/(When ~ dies, )(put|shuffle) it (on top of|into) its owner's library/g,'$1$2 ~ $3 its owner\'s library'); // "it" is ~ itself here
  // copies of abilities (request 302): new targets are always offered; "if it isn't a mana ability" belongs to the event
  o=o.replace(/([Cc]opy target (?:activated or )?triggered ability [^.\n]*\.) You may choose new targets for the cop(?:y|ies)\./g,'$1');
  o=o.replace(/(Whenever (?:you activate|an ability of (?:equipped|enchanted))[^\n.]*?), if it isn't a mana ability,/g,"$1 that isn't a mana ability,").replace(/(Whenever (?:an opponent|a player) activates[^\n.]*?), if it isn't a mana ability,/g,"$1 that isn't a mana ability,");
  o=o.replace(/(Whenever (?:you activate|an ability of (?:equipped|enchanted))[^\n]*?\bcopy )(?:that ability|it)\. You may choose new targets for the cop(?:y|ies)\./g,'$1that activated ability.');
  o=o.replace(/\b(creature|permanent)((?: with mana value [^.,]+?)?) that's one or more colors\b/g,'noncolorless $1$2');
  o=o.replace(/(gains? flashback until end of turn)\. The flashback cost is equal to (?:its|that card's) mana cost\./g,'$1.').replace(/\. This effect doesn't remove ~\./g,'.'); // granted flashback: always the card's mana cost (zg …,fb / fba)
  /* a character card calls itself he or she (Hercules: "put a +1/+1 counter on him. He gains indestructible"): it. Only for legendary creatures, only the third person forms */if(/Legendary/.test(d.t)&&/Creature/.test(d.t))o=o.replace(/\b([Hh])e\b|\b([Ss])he\b/g,(m,h,s2)=>(h||s2)===(h||s2).toUpperCase()?'It':'it').replace(/\b(him|her)self\b/g,'itself').replace(/\bhim\b/g,'it').replace(/\bhis\b/g,'its').replace(/\bher (?=power|toughness|controller|owner|abilities|mana value|colou?r|name|base|first|last|equipment|aura)/gi,'its ').replace(/\bher\b/g,'it');
  o=o.replace(/\([^)]*\)/g,'').replace(/[’]/g,"'").replace(/CARDNAME|NICKNAME/g,'~').replace(/this (creature|artifact|enchantment|land|spell|card|permanent|Equipment|Aura|Vehicle|token|planeswalker|Saga)\b/gi,'~');
  // mana spent on the spell: the condition goes to the front, where the reader looks for it
  o=o.replace(/(When ~ enters, )sacrifice it unless ((?:\{[WUBRG]\})+) was spent to cast it\./g,'$1if no $2 was spent to cast it, sacrifice it.');
  o=o.replace(/(^|\n|\. )([A-Z~][^.\n{]*) if (\{[WUBRG]\}) was spent to cast ~\.(?= |\n|$)/g,(m,a,b,c)=>/ unless | instead\b/.test(b)?m:`${a}If ${c} was spent to cast ~, ${b[0].toLowerCase()+b.slice(1)}.`);
  o=o.replace(/ *\n(\d+)(?:[—–-](\d+)|(\+))? \| /g,(x,b,c,d)=>` ⟦${b}!${c||d||''}⟧ `); // the rows of a dice table belong to the line before
  o=o.replace(/( Activate only [^.\n⟦]*\.)( ⟦[^\n]*)/g,(x,a,b)=>b.trimEnd()+a); // the rows first, then the restriction, where the reader looks for it
  const lines=o.split('\n').map(x=>x.trim()).filter(Boolean),fx=[],ab=[];
  /* request 229: "Max speed — …" is a condition on that ability; "Start your engines!" gives speed 1 (N:spd) */
  lines.forEach((l,i)=>{const x=l.match(/^Max speed — (.+)$/);if(!x)return;let t=x[1],w;
    if(w=t.match(/^((?:When|Whenever|At) .+?), (.+)$/)){const k=t.indexOf(', ',ltrig(w[1].replace(/^\w+ /,''))?0:w[1].length+2);lines[i]=t.slice(0,k)+', if you have max speed, '+t.slice(k+2)}
    else if(/^[^".]+: /.test(t))lines[i]=t.replace(/\s*$/,' Activate only if you have max speed.');
    else lines[i]='As long as you have max speed, '+t[0].toLowerCase()+t.slice(1)});
  if(lines[0]&&/^Start your engines!$/.test(lines[0])||lines.some(l=>/^Start your engines!$/.test(l))){for(let i=lines.length;i--;)if(/^Start your engines!$/.test(lines[i]))lines.splice(i,1);fx.push('N:spd')}
  /* "target creature that player controls": read like "an opponent controls" when scopeTargets then narrows every target to that player */
  if(!d.scoped)lines.forEach((l,i)=>{
    if(!/\btarget [^.;]*?\b(?:that|defending) player controls\b/.test(l)||/\beach opponent\b/.test(l))return;
    const own=l.match(/\btarget [^.;]*?\b(?:that|defending) player controls\b/g).length,y=l.replace(/(\btarget [^.;]*?\b)(?:that|defending) player controls\b/g,'$1an opponent controls');
    const r=learn({...d,o:y,scoped:1});
    if(!r.un.length&&(scopeTargets(l,r.fx).join(';').match(/defp(?![./])/g)||[]).length===own)lines[i]=y;
  });
  paidExtra(lines,fx,ab);
  /* once per game (exhaust, power-up) and twice each turn: N:limit,ACTIVATION,KIND, added when the ability itself is read (requests 32, 41) */
  const LIM=[];lines.forEach((l,i)=>{const m=l.match(/^(?:(Exhaust|Power-up) — )?(.+?)(?: Activate no more than (twice) each turn\.)?$/i);if(m&&(m[1]||m[3])){lines[i]=m[2];LIM.push([m[2],m[3]?'twice':m[1][0].toUpperCase()==='E'?'exhaust':'power'])}});let kw='',un=[],mana='';const spell=SPL.test(d.t);
  /* "This ability costs {1} less to activate for each …": N:abr counts for every ability of the card, so only when it has no second one */{const k=lines.findIndex(l=>/ This ability costs \{1\} less to activate for each [^.]+\./.test(l)),A=lines.filter(l=>/^(?:[^"“]*?\}|[^"“:]*~): (?!Add )/.test(l)||/^(?:Equip|Crew|Cycling|Reconfigure|Level up)\b/.test(l));if(k>=0&&A.length===1&&A[0]===lines[k]){const q=lines[k].match(/ This ability costs \{1\} less to activate for each ([^.]+)\./),c=lcount(q[1].replace(/^other /,''));const o=/^other /.test(q[1]);if(c&&(!o||/^n[A-Z][A-Za-z]*$/.test(c)&&d.t.includes(c.slice(1)))){lines[k]=lines[k].replace(q[0],'').replace(/^(Equip [^.]+)\.?$/,'$1').trim();fx.push('N:abr,'+c+(o?'+-1':''));ab.push({tr:['N'],fx:[fx.at(-1)],ok:1,txt:q[0].trim()})}}}
  {const k=lines.findIndex(l=>/^Phasing$/.test(l));if(k>=0){lines.splice(k,1);fx.push('N:phs');ab.push({tr:['N'],fx:['N:phs'],ok:1,txt:'Phasing'})}} // request 178
  // backup N: an enters trigger with N +1/+1 counters on a target creature; another creature also gains the abilities below it until end of turn (bku)
  {const k=lines.findIndex(l=>/^Graft \d+$/.test(l));if(k>=0){const n=+lines[k].split(' ')[1];lines.splice(k,1);fx.push(`N:e,${n}`,'nA=Creature:grf');ab.push({tr:['N','nA'],fx:[`N:e,${n}`,'nA=Creature:grf'],ok:1,txt:'Graft '+n})}} // graft N: enters with N counters, may move one onto each creature that enters
  const BK=lines.findIndex(l=>/^Backup \d+$/.test(l)),BKN=BK>=0?+lines[BK].split(' ')[1]:0,BKL=BK>=0?lines.splice(BK).slice(1):null;if(BKL)lines.push(...BKL);
  // level up: "LEVEL a-b" / "LEVEL a+" blocks with power/toughness and abilities that need that many level counters
  if(lines.some(l=>/^LEVEL \d+(?:-\d+|\+)$/.test(l))){const LP=(f,txt)=>{fx.push(f);ab.push({tr:[/^[aLoqG]/.test(f)?f.slice(0,f.indexOf(':')):f.split(':')[0].replace(/[=?~].*$/,'')],fx:[f],ok:1,txt})},bp=(d.pt||'').split('/').map(Number),keep=[],LV=[];let cur=null;
    for(const l of lines){let q;if(q=l.match(/^Level up ((?:\{[^}]+\})+)$/i)){keep.push(q[1]+': Put a level counter on ~.');o+='\nlevel counter';continue}if(q=l.match(/^LEVEL (\d+)(?:-(\d+)|\+)$/)){cur={c:'lvl!'+q[1]+(q[2]?'!'+q[2]:''),pt:null,L:[]};LV.push(cur);continue}if(cur&&!cur.pt&&/^\d+\/\d+$/.test(l)){cur.pt=l;continue}(cur?cur.L:keep).push(l)}
    lines.length=0;lines.push(...keep);
    for(const B of LV){if(B.pt&&bp.length===2&&!isNaN(bp[0])){const[x,y]=B.pt.split('/').map(Number);if(x!==bp[0]||y!==bp[1])LP(`N?${B.c}:B,${x-bp[0]},${y-bp[1]},`,B.pt)}
      if(!B.L.length)continue;const r=learn({...d,o:B.L.join('\n'),pt:''});if(r.un.length||r.mana){un.push(...B.L);continue}
      if(r.kw)LP(`N?${B.c}:B,0,0,${r.kw}`,B.L.join(' '));for(const f of r.fx){const i=f.indexOf(':'),t=f.slice(0,i);const T=/^[aLoyqG]/.test(t)?t.replace(/^([^?~]*)(\?([^~]*))?(~.*)?$/,(_,a,_c,c,k)=>a+'?'+B.c+(c?'&'+c:'')+(k||'')):t.replace(/^([^=?~]*)(=[^?~]*)?(\?([^~]*))?(~.*)?$/,(_,a,fl,_c,c,k)=>a+(fl||'')+'?'+B.c+(c?'&'+c:'')+(k||''));LP(T+f.slice(i),B.L.join(' '))}}}
  /* two abilities with the same cost ("{U}: … flying" and "{U}: … hexproof") must stay two abilities: the later one gets '#' in its cost key */const usedA=new Set(),akey=t=>t.replace(/\?.*$/,'');
  const add=(trs0,e0,txt)=>{/* an activated ability has no place for "you may …. If you do" */if(e0.ok&&e0.pay&&trs0?.some(t=>/^a/.test(t)))e0={fx:[QT(txt)],ok:0};
    // "you may attach": choosing no target declines; "you may put it on top of its owner's library": asked first
    if(/\byou may attach /i.test(txt))e0={...e0,fx:e0.fx.map(x=>{const y=x.split(',');return /^!{0,2}eqa$/.test(y[0])&&y[3]!=='*'&&!(y[4]||'').includes('o')?[y[0],y[1],y[2],y[3]||'',(y[4]||'')+'o'].join(','):x})};
    if(!e0.pay&&/\byou may put (?:it|~) (?:into|on) (?:the |its )/i.test(txt)&&e0.fx.every(x=>/^tlb,/.test(x)))e0={...e0,pay:'~|'};
    // coin flips and clashes: "If you win the flip, …" is a condition on later effects of the same ability
    if(!e0.ok&&/\bflips? |\bclash\b/i.test(txt)&&/^\?,/.test(e0.fx.at(-1)||'')&&!trs0.some(t=>/^[aLqg].*\?|^[cC]/.test(t))){const r=lcoin(e0.fx.at(-1).slice(2).replace(/‚/g,','));if(r&&!/^S/.test(trs0[0]||'')&&/^(?:coin|cla,O)$/.test(r.fx[0])&&/^\?>won:(?:K|p|t|J|h|S|ut),/.test(r.fx[1]||''))/* the target is chosen before the flip */r.fx=[r.fx[1].replace('>won',r.fx[0]==='coin'?'>flip':'>clash'),...r.fx.slice(2)];if(r&&!(r.pay&&e0.pay))e0={...e0,fx:r.fx,pay:e0.pay||r.pay||(/\byou may (?:flip|clash)\b/i.test(txt)?'~|':''),ok:1,part:undefined}}
    /* "if you cast it" is only known to the card's own enter trigger */if(e0.cnd&&/(?:^\?|&)(?:cst|fh)(?:&|$)/.test(e0.cnd)&&trs0.some(t=>!/^e(?:$|[~?])/.test(t)))e0={fx:[QT(txt)],ok:0};const trs=trs0.map(tr=>{if(!/^[aq]/.test(tr))return tr;let t=tr;while(usedA.has(akey(t)))t=t.replace(/^([^|]*\|[^&?]*)/,'$1#');return t});for(const t of trs)if(/^[aq]/.test(t))usedA.add(akey(t));if(trs.length&&trs.every(t=>/^c(=|\?|$)/.test(t))&&/^(?:When|Whenever) you cast [^,]+, it gains haste until end of turn/i.test(txt))e0={...e0,fx:e0.fx.map(x=>/^b,0,0,H(,I)?$/.test(x)?'chs':x)};{const isB=x=>/^!{0,2}(?:b,[^,]*,[^,]*,[^,]*|us),[IC]$/.test(x);if(e0.fx.some(isB)){const itJ=trs.every(tr=>/^(n|nA|m|k|H|dd|pc|pco|tc|bl|k[EYO]w?|HO|hY|btA|ddA|bkA)=/.test(tr))||trs.length>1&&trs.includes('e')&&trs.every(tr=>tr==='e'||/^(n|nA)=/.test(tr));const modal=e0.fx.some(x=>x[0]==='!'),body=(/^(When|Whenever|At) /.test(txt)?txt.replace(/^[^,]*, /,''):txt.replace(/^[^:"]*: /,'')).replace(/\b(?:it|that creature)\b[\s\S]*$/i,'');let hasT=!modal&&/\btarget\b/i.test(body),bad=false;const F=e0.fx.map(x=>{if(x[0]==='!'&&x[1]!=='!')hasT=false;if(isB(x)){if(hasT)return x.replace(/,[IC]$/,',Z');if(!itJ&&/,C$/.test(x))bad=true;return x}if(/(^|,)T(,|$)|^!{0,2}p,/.test(x))hasT=true;return x});e0=bad?{...e0,fx:[QT(txt.replace(/^.*?, /,''))],ok:0}:{...e0,fx:F}}}/* a token copy of "it" / "that creature": the event's permanent (J), or this card (S) for its own triggers */if(e0.fx.some(x=>/^!{0,2}cp,(?:I|That)\b/.test(x))){
    const other=trs.every(t=>/^(?:n|nA|m|k|H|h|pc|pco|tc|d[A-Z]?|k[EYO]w?|HO|hY|wx|btA|ddA|bkA)=/.test(t)),mine=trs.every(t=>/^(?:e|dS|dc|k|h|z|u|bc|a|L|g|xk)(?:[?~|+\-\d]|$)/.test(t)||/^[aL]|^C\d/.test(t));
    /* "exile a creature card from your graveyard. If you do, … a copy of that card": what the cost exiled */if((/&G!/.test(e0.pay||'')||trs.every(t=>/&G!/.test(t)))&&!other)e0={...e0,fx:e0.fx.map(x=>x.replace(/^(!{0,2}cp,)(?:I|That)\b/,'$1E'))};
    e0=e0.fx.some(x=>/^!{0,2}cp,That\b/.test(x))&&!other||!other&&!mine?{...e0,fx:[QT(txt.replace(/^.*?, /,''))],ok:0}:{...e0,fx:e0.fx.map(x=>x.replace(/^(!{0,2}cp,)(?:I|That)\b/,'$1'+(other?'J':'S')))};
  }
    // "{2}: If ~ isn't a creature, …": an activated or loyalty ability looks at the condition while it resolves
    if(e0.ok&&e0.cnd&&trs.some(t=>/^[aL]/.test(t))){
      const plainPart=x=>/^!{0,2}[a-zA-Z]+(?:,|$)/.test(x)&&!/^\?/.test(x);
      e0=trs.every(t=>/^[aL][^?~]*$/.test(t))&&!e0.pay&&!e0.cnd.includes('>')&&e0.fx.every(plainPart)&&!e0.fx.some(x=>x[0]==='!')?{...e0,cnd:'',fx:e0.fx.map(x=>'?>'+e0.cnd.slice(1)+':'+x)}:{fx:[QT(txt)],ok:0};
    }
    const k=trs.map(tr=>{const itW=/^x/.test(tr)?'X':/^(n|nA|m|k|H|dd|pc|pco|tc|bl|k[EYO]w?|HO|hY|btA|ddA|bkA)=/.test(tr)?'J':'S',e={...e0,fx:e0.fx.map(x=>/^!{0,2}(P,|ct,|dbc)/.test(x)?x.replace(/^(!{0,2}(?:P,[^,]+|ct,[^,]+,[^,]+|dbc)),I(?=,|$)/,'$1,'+itW):/^!{0,2}(?:b,[^,]*,[^,]*,[^,]*|us),[IC](?:,yn)?$/.test(x)?x.replace(/,[IC](?=(?:,yn)?$)/,itW==='J'?',J':''):/^!{0,2}tlb,.,I$/.test(x)?x.replace(/,I$/,itW==='J'?',J':''):/^!{0,2}eqa,/.test(x)?x.replace(/^(!{0,2}eqa,)I(?=,)/,'$1'+(itW==='X'?'?':itW)).replace(/^(!{0,2}eqa,[^,]*,)I(?=,|$)/,'$1'+(itW==='X'?'E':itW)):/^!{0,2}ckw,[^,]*,I/.test(x)?x.replace(/,I(?=,|$)/,','+itW):x)};const base=tr.replace(/\?.*$/,''),c0=(tr.match(/\?.*$/)||[''])[0],ec=e.cnd&&!/^[aL]/.test(tr)?e.cnd:'',c=c0&&ec?c0+'&'+ec.slice(1):c0||ec;return e.fx.map(x=>{/* one part with its own optional cost (lmayKey), or for a kicked spell only (lkick) */{const w=x.match(/^\?(~[^:]+|\^?kik):(.+)$/);if(w&&!/^[aL]/.test(tr)&&!e.pay){const s=base+c;return(w[1][0]==='~'?s+w[1]:s+(s.includes('?')?'&':'?')+w[1])+':'+w[2]}}const key=/^[aL]/.test(tr)?tr+(/^L/.test(tr)?e.pay||'':''):base+c+(e.pay||''),late=x.replace(/^(!{1,2})(\?>[^:]+:)/,'$2$1').match(/^\?(>[^:]+):(.+)$/);if(!late)return key+':'+x;const i=key.search(/~/),h=i<0?key:key.slice(0,i),r=i<0?'':key.slice(i),j=h.indexOf('?');return(j<0?h+'?'+late[1]:/^[aL]/.test(h)&&h.slice(j)==='?srs'?h.slice(0,j)+'?'+late[1]/* the restriction is checked for the first effect */:h.slice(0,j)+'?>'+h.slice(j+1)+'&'+late[1].slice(1))+r+':'+late[2]})}).flat();fx.push(...k);ab.push({tr:trs.map(t=>t.replace(/[=?~].*$/,'')),fx:k,ok:e0.ok,txt});if(!e0.ok)un.push(txt)};
  for(let i=0;i<lines.length;i++){let l=lines[i],m,lim='';
    /* "Exhaust — COST: …" once per game, "Power-up — COST: …" once per game and cheaper the turn ~ entered: N:limit,<activation>,exhaust|power (request 41) */{const q0=l.match(/^(Exhaust|Power-up) — (?=[^:]+: )/);if(q0){lim=q0[1]==='Exhaust'?'exhaust':'power';l=l.slice(q0[0].length)}}
    // "When ~ dies, you may exile it" is a cost paid from the graveyard; "it assigns no combat damage" is said of ~
    l=l.replace(/^When ~ dies, you may exile it\b(?=\. If you do| and collect evidence)/,'When ~ dies, you may exile ~ from your graveyard').replace(/^(Whenever ~ attacks and isn't blocked, )it (?=assigns no combat damage)/,'$1~ ');
    /* boast: the restriction is only in reminder text, which is gone by now */if(/^Boast — [^:]+: /.test(l))l=l.replace(/^Boast — /,'').replace(/\s*$/,' Activate only if ~ attacked this turn and only once each turn.');
    l=l.replace(/^(?!(?:I|II|III|IV|V|VI)(?:, (?:I|II|III|IV|V|VI))* —)(?!Max speed)(?:[A-Z][\w',!’ -]{2,40}) — (?=When|At the|Whenever|\{|Sacrifice|Discard|~|Creatures|Each|As long|If )/,'').replace(/^You may exert ~ as it attacks\. When you do,/,'Whenever ~ attacks, you may exert ~. When you do,');
    // choice with bullet points
    if(/(?:Choose (?:one|two|up to|any|one or)|Choose one)[^•]*—?$/i.test(l)&&/^•/.test(lines[i+1]||'')){const B=[];while(/^•/.test(lines[i+1]||''))B.push(lines[++i].replace(/^•\s*(?:[A-Z][\w' ]+ — )?/,''));
      /* "Choose one. X is …": the header defines X, which the modes would read as the mana X */if(/Choose [^—]*?\.\s*X is /i.test(l)){un.push(l+' '+B.join(' '));continue}
      /* "Choose one. If …, choose two instead": the larger choice is not read (the commander case is N:mx,c) */if(/[Cc]hoose [^—]*\binstead\b/.test(l)&&!/If you control a commander(?: as you cast ~)?, you may choose both/.test(l)&&!(spell&&KICKTWO.test(l)&&B.length>=2&&(B.length===2||/ choose two /.test(l)))){un.push(l+' '+B.join(' '));continue}
      /* "choose one that hasn't been chosen" (ever; the engine only remembers modes chosen this turn, N:mxu), "choose one at random" and "choose up to X / that many" have no mode count in the engine */if(/that hasn.t been chosen(?! this turn)|[Cc]hoose (?:one|two) at random|[Cc]hoose up to (?:x|that many)\b/i.test(l)){un.push(l+' '+B.join(' '));continue}
      /* the engine's modes have no optional cost and no condition of their own: such a mode stays unread (Lord Skitter's Butcher made the sacrifice free) */const E=B.map(b=>{const x=leff(b);return x.pay||x.cnd?{fx:[QT(b)],ok:0}:x}),e={fx:E.flatMap((x,j)=>x.ok?x.fx.map((y,k)=>(k?'!!':'!')+y):['!'+QT(B[j])]),ok:E.every(x=>x.ok)?1:0};
      /* "... this turn" is N:mxu, which remembers a mode by its first operation: only when those differ */if(/that hasn.t been chosen this turn/i.test(l)){const o1=E.map(x=>x.ok&&x.fx[0]?x.fx[0].split(',')[0]:'?');if(new Set(o1).size!==o1.length||o1.includes('?')){un.push(l+' '+B.join(' '));continue}if(!fx.includes('N:mxu'))fx.push('N:mxu')}
      const h=l.replace(/,? ?Choose .*$/i,'').replace(/ —$/,'');let tr=spell?['S']:null;if(m=h.match(/^(?:When|Whenever|At) (.+)$/i))tr=ltrig(m[1]);else if(m=h.match(/^([^"]+):$/)){const c=lac(m[1]),q=l.match(/ Activate (?:this ability )?only [^.]+\./),z=q?lactr('x'+q[0]):{c:''};/* "Choose one. Activate only as a sorcery.": the restriction belongs to the cost */tr=c&&z&&[c+(z.c?'?'+z.c:'')]}if(tr){add(tr,e,l+' '+B.join(' '));if(/If you control a commander(?: as you cast ~)?, you may choose both/.test(l))fx.push('N:mx,c');if(KICKTWO.test(l))fx.push('N:mx,k')}else un.push(l);continue}
    // "{cost}: Return ~ from your graveyard to the battlefield" is activated from the graveyard
    if(m=l.match(/^([^":]+): Return ~ from your graveyard to the battlefield( tapped)?( with a finality counter on it)?\.( Activate only as a sorcery\.)?$/)){const c=lac(m[1]);if(c&&/^[ag]/.test(c)){const f='g'+c.slice(1)+(m[4]?'?srs':'')+':bre,0,'+(m[2]?'t':'')+(m[3]?',f':'');fx.push(f);ab.push({tr:[f.split(':')[0].replace(/\?.*$/,'')],fx:[f],ok:1,txt:l});continue}}
    // "You may cast ~ as though it had flash if you pay {N} more to cast it" on any card, also instants and sorceries' sorcery-speed cousins (request 37)
    if(m=l.match(/^You may activate abilities of (other )?creatures you control as though those creatures had haste\.$/)){const F='N:hab'+(m[1]?',o':'');fx.push(F);ab.push({tr:['N'],fx:[F],ok:1,txt:l});continue}
    if(m=l.match(/^You may cast ~ as though it had flash if you pay \{(\d+)\} more to cast it\.$/)){fx.push('N:flashCost,'+m[1]);ab.push({tr:['N'],fx:['N:flashCost,'+m[1]],ok:1,txt:l});continue}
    /* "Reinforce N—COST": COST, discard ~: put N +1/+1 counters on target creature */if(m=l.match(/^Reinforce (\d+)\s*[—-]\s*((?:\{[0-9WUBRGC]\})+)$/)){const c=`y${lcost(m[2])}|`,L=c+`:P,${m[1]},T`;fx.push(L);ab.push({tr:[c],fx:[L],ok:1,txt:l});continue}
    // keywords
    /* Equipment (request 282): Job select, a flavor name before "Equip", "Equip legendary creature {1}" */
    if(/^When enchanted (?:creature|land|permanent|artifact) (?:dies|is put into a graveyard), return that card to its owner's hand\.$/.test(l)){const F='xd:rbi,h';fx.push(F);ab.push({tr:['xd'],fx:[F],ok:1,txt:l});continue}
    if(l==='Job select'&&/Equipment/.test(d.t)){const F='e:lw,{Hero~1/1~~~Token Creature Hero';fx.push(F);ab.push({tr:['e'],fx:[F],ok:1,txt:l});continue}
    if(m=/Equipment/.test(d.t)&&l.match(/^(?:[A-Z][^."\n—]* — )?Equip (?:([A-Za-z][^{]*?) )?((?:\{[0-9WUBRG]\})+)$/)){
      const w=m[1]&&m[1].replace(/, or |, /g,' or '),q=w&&(/^commander$/i.test(w)?{flt:'cmd'}:lnp(w.replace(/^([A-Z][a-z]+(?: or [A-Z][a-z]+)*)$/,'$1 creature'))),leg=w==='legendary creature';
      if(!w||leg||q?.flt&&!/[!:;#,+*@]/.test(q.flt)&&!/planeswalker/i.test(w)){const F=`q${lcost(m[2])}|:at${leg?',leg':w?',='+q.flt:''}`;fx.push(F);ab.push({tr:[F.slice(0,F.indexOf(':'))],fx:[F],ok:1,txt:l});continue}}
    // Champion a Goblin; Replicate {1}{R}; Awaken 3—{4}{U}; Encore {3}{B} (requests 292, 293, 294 and 296)
    if(m=l.match(/^Champion an? (.+)$/)){const q=lnp('another '+m[1]+' you control');if(q?.flt&&!/[!:;,]/.test(q.flt)){const L=['e:sux,'+q.flt+',,x','lv:rx'];fx.push(...L);ab.push({tr:['e','lv'],fx:L,ok:1,txt:l});continue}}
    // Strive: the price of each target beyond the first; the effect has kk+1 targets
    if(spell&&(m=l.match(/^(?:Strive [\u2014-] )?(?:~|This spell) costs ((?:\{[0-9WUBRGC]+\})+) more to cast for each target beyond the first\.?$/))){const F=`N:kk,${lcost(m[1])},s`;fx.push(F);ab.push({tr:['N'],fx:[F],ok:1,txt:l});continue}
    if(spell&&(m=l.match(/^Replicate ((?:\{[0-9WUBRGC]+\})+)$/))){const L=[`N:kk,${lcost(m[1])},r`,'cs?kik:cq,kk'];fx.push(...L);ab.push({tr:['N','cs'],fx:L,ok:1,txt:l});continue}
    if(spell&&(m=l.match(/^Awaken (\d+)\s*[—-]\s*((?:\{[0-9WUBRGC]\})+)$/))){const c=lcostMore(d.cost,lcost(m[2]));if(c){const L=[`N:kk,${c},w`,`S?kik:bcr,T,0/0,H,Elemental,,p,Land,Y,,${m[1]}`];fx.push(...L);ab.push({tr:['N','S'],fx:L,ok:1,txt:l});continue}}
    // Soulbond (request 300): "both creatures have flying", "each of those creatures gets +2/+2" or has an ability in quotes
    if(l==='Soulbond'){const L=['e:sbp','n=Creature:sbp,J'];fx.push(...L);ab.push({tr:['e','n'],fx:L,ok:1,txt:l});continue}
    if(m=l.match(/^As long as ~ is paired with another creature, (?:both creatures|each of those creatures) (?:gets? (\+\d+)\/(\+\d+)|(?:has|have) (?:"([^"]+)"|(.+?)))\.?$/)){let L=null;
      if(m[1])L=[`N:N,Q,${+m[1]},${+m[2]},,`];
      else if(m[4]){let k='';for(const w of m[4].toLowerCase().split(/,? and |, /)){if(!LK[w]){k=null;break}k+=LK[w]}
        if(k)L=[`N:N,Q,0,0,${k},`]}
      else{const r=learn({n:'Granted Ability',t:'Creature',cost:'',pt:'1/1',o:m[3]});
        if(![].concat(r.un||[]).length&&!r.kw&&!r.mana&&r.fx.length&&r.fx.every(f=>!/[@;]/.test(f)&&!/^[NS]/.test(f)&&f.split(':')[0]===r.fx[0].split(':')[0]))L=r.fx.map(f=>`N:${/^a/.test(f)?'ga,Q,':'gt,Q,'}${f.replace(/,/g,'@')}`)}
      if(L){fx.push(...L);ab.push({tr:['N'],fx:L,ok:1,txt:l});continue}}
    // Morph—Discard a card: a cost that isn't mana. "As ~ is turned face up, put five +1/+1 counters on it" happens at once (request 298)
    if(m=l.match(/^(Morph|Megamorph|Disguise)\s*[—-]\s*([^{.]+)\.?$/)){const c=lpay(m[2][0].toLowerCase()+m[2].slice(1));if(c&&/^\|/.test(c)&&!/[&]C!/.test(c)){const F=`N:mph,${c},${{Morph:'',Megamorph:'m',Disguise:'d'}[m[1]]}`;fx.push(F);ab.push({tr:['N'],fx:[F],ok:1,txt:l});continue}}
    if(m=l.match(/^As ~ (enters or )?is turned face up, put (.+) counters on it(, where X is .+)?\.$/)){const r=lcl0(`put ${m[2]} counters on ~${m[3]||''}`,{});if(r?.length===1&&/^P,[^,]+,S$/.test(r[0])){const L=['tux:'+r[0],...(m[1]?['N:e,'+r[0].split(',')[1]]:[])];fx.push(...L);ab.push({tr:L.map(x=>x.split(':')[0]),fx:L,ok:1,txt:l});continue}}
    if(m=l.match(/^Encore ((?:\{[0-9WUBRGC]+\})+)$/)){const F=`g${lcost(m[1])}|E?srs:ecr`;fx.push(F);ab.push({tr:[F.split('?')[0]],fx:[F],ok:1,txt:l});continue}
    // costs that aren't only mana (request 235): "Kicker—Sacrifice a land.", "Buyback—{1}, Discard a card.", "Echo—Discard a card.", "Cumulative upkeep—Pay 2 life."
    if(m=l.match(/^(Kicker|Buyback|Echo|Cumulative upkeep)\s*[—-]\s*(?!\{[^.]*\}$)([^.]+)\.?$/)){const c=lpay(m[2].replace(/, ([A-Z])/g,(_,x)=>', '+x.toLowerCase()));if(c&&!/[&]C!/.test(c)&&!(/^E|^Cu/.test(m[1])&&/&(?!S!|D!|[tE]!)/.test(c))){const F=/^K/.test(m[1])?`N:kk,${c},`:/^B/.test(m[1])?`N:kk,${c},b`:`N:${/^E/.test(m[1])?'ec':'cu'},${c}`;fx.push(F);ab.push({tr:['N'],fx:[F],ok:1,txt:l});continue}}
    if(m=l.match(/^Flashback\s*[—-]\s*((?:\{[0-9WUBRGC]\})+), ([^.]+)\.?$/)){const c=lac(m[2]);if(c){const ex=c.split('|')[1];fx.push(`N:f,Fl,${lcost(m[1])}|${ex}`);ab.push({tr:['N'],fx:[`N:f,Fl,${lcost(m[1])}|${ex}`],ok:1,txt:l});continue}}
    if(/^[A-Z][^.]*$/.test(l)&&!/^(When|At|Sacrifice|Discard|Pay|Choose)/.test(l)&&!/: /.test(l)){let ok=1,k2='',f2=[],bad=0;
      for(const w0 of l.split(/[,;] (?=[a-zA-Z])/)){const w=w0.trim().toLowerCase();let q;if(LK[w])k2+=LK[w];else if(q=w.match(/^ward[ —]*((?:\{[0-9wubrgc]\})+)$/)){k2+='W';f2.push('N:wd,'+lcost(q[1].toUpperCase()))}else if(/^ward[ —]/.test(w))k2+='W';else if(/^hexproof from/.test(w))k2+='X';else if(w==='changeling')f2.push('N:chg');else if(w==='sunburst')f2.push(.../Creature/.test(d.t)?['N:e,spentColors']:['N:e,spentColors,qc','N:qn,charge']);else if(q=w.match(/^protection from (.+)$/)){const F=prF(q[1]);if(!F){ok=0;break}f2.push(...F.map(x=>'N:pr2,'+x))}else if(LNULL.test(w));
        else if(q=w.match(/^(equip|cycling|basic landcycling|\w+cycling|flashback|unearth|embalm|eternalize|crew|reconfigure|disturb)[ —]*((?:\{[^}]+\})+|\d+)$/)){const c=lcost(q[2].toUpperCase()),a=q[1];if(a==='equip')f2.push(`q${c}|:at`);else if(a==='crew')f2.push('a|:cw,'+q[2]);else if(a==='cycling')f2.push(`y${c}|:D,1,Y`);else if(/cycling$/.test(a))f2.push(`y${c}|:`+(/basic|plains|island|swamp|mountain|forest|land/.test(a)?'R,1,h':'U'));else if(a==='reconfigure')f2.push(`q${c}|:at`);else f2.push(`N:f,${cap1(a).slice(0,2)},${c}|`)}
        else if(w==='storm')f2.push('cs:cq,sa+-1');else if(w==='mentor')f2.push('k:P,1,T,atkr.pl#op');else if(w==='training')f2.push('k?trn:P,1,S');else if(w==='ravenous')f2.push('N:e,x','e?x!5:D,1,Y');else if(q=w.match(/^toxic (\d+)$/))f2.push('N:tox,'+q[1]);else if(q=w.match(/^renown (\d+)$/))f2.push('h:ren,'+q[1]);else if(q=w.match(/^saddle (\d+)$/))f2.push('a|:sdl,'+q[1]);else if(q=w.match(/^modular (\d+)$/))f2.push('N:e,'+q[1],'dS?hp1~|:P,tc,T,Artifact');else if(q=w.match(/^vanishing (\d+)$/))f2.push(`N:e,${q[1]},time`,'u:van');else if(q=w.match(/^fading (\d+)$/))f2.push(`N:e,${q[1]},fade`,'u:van,f');else if(q=w.match(/^(outlast|offspring)[ —]*((?:\{[^}]+\})+)$/)){const c=lcost(q[2].toUpperCase());f2.push(...q[1]==='outlast'?[`a${c}|T:P,1,S`]:[`N:kk,${c},o`,'e?kik:cp,S,,,,1/1'])}
        else if(q=w.match(/^(madness|plot|foretell|blitz|warp|spectacle|surge)[ —]*((?:\{[^}]+\})+)$/)){const c=lcost(q[2].toUpperCase()),k=q[1];if(/X/.test(c)){ok=0;break}f2.push(k==='madness'?'N:mad,'+c:k==='plot'?`y${c}|:plt`:k==='foretell'?'y2|:fts,'+c:k==='spectacle'?`N?oll:aw,${c}|,off`:k==='surge'?`N?csp:aw,${c}|,off`:`N:aw,${c}|,${k}`)}
        else if(q=w.match(/^mobilize (\d+)$/))f2.push(`k:O,${q[1]},${tokSpec('Warrior','1/1','R','','Token Creature Warrior')},Y,as`);else if(w==='jump-start')f2.push(`N:f,Js,${d.cost||'0'}|&D!1`);else if(q=w.match(/^(harmonize|transmute|scavenge)[ —]*((?:\{[^}]+\})+)$/)){const c=lcost(q[2].toUpperCase());if(/X/.test(c)){ok=0;break}const pw=(d.pt||'').split('/')[0];if(q[1]==='harmonize')f2.push(`N:f,Ha,${c}|`);else if(q[1]==='transmute')f2.push(`y${c}|:U,h,1,eq${parseCost(d.cost||'').cmc}`);else if(/^\d+$/.test(pw))f2.push(`g${c}|X:P,${pw},T`);else{ok=0;break}}else if(q=w.match(/^firebending (\d+)$/))f2.push(`k:M,R,${q[1]}`);else if(q=w.match(/^miracle[ —]*((?:\{[^}]+\})+)$/)){const c=lcost(q[1].toUpperCase());f2.push('N:mir,'+c)}else if(q=w.match(/^(commander )?ninjutsu[ —]*((?:\{[^}]+\})+)$/)){const c=lcost(q[2].toUpperCase());if(/X/.test(c)){ok=0;break}f2.push('N:nj,'+c+(q[1]?',,z':''))}else if(q=w.match(/^devour (?:(artifact|land|food) )?(\d+)$/))f2.push('N:dvr,'+q[2]+(q[1]?','+q[1][0].toUpperCase()+q[1].slice(1):''));else if(q=w.match(/^bestow[ —]*((?:\{[^}]+\})+)$/)){const c=lcost(q[1].toUpperCase());if(/X/.test(c)){ok=0;break}f2.push(`N:aw,${c}|,bw`)}else if(w==='unleash')f2.push('N:unl');else if(q=w.match(/^dredge (\d+)$/))f2.push('N:drg,'+q[1]);else if(w==='ingest')f2.push('h:I,1,X,x');else if(w==='retrace')f2.push(`N:f,Rt,${d.cost||'0'}|&D!1!Land`);else if(q=w.match(/^rampage (\d+)$/))f2.push(`bl:b,nbx*${q[1]},nbx*${q[1]},`);else if(w==='umbra armor'||w==='totem armor')f2.push('N:umb');
        else if(w==='prowess')f2.push('c=nonCreature:b,1,1,');/* requests 23, 25: enlist, casualty N, squad {cost} (one token copy per payment) */else if(w==='enlist')f2.push('N:enlist');else if(q=w.match(/^casualty (\d+)$/))f2.push('N:casualty,'+q[1]);else if(q=w.match(/^emerge(?: from (artifact|enchantment|land))?[ —]*((?:\{[0-9wubrgc]+\})+)$/))f2.push(`N:emg,${lcost(q[2].toUpperCase())},${q[1]?q[1][0].toUpperCase()+q[1].slice(1):'Creature'}`);else if(q=w.match(/^squad[ —]*((?:\{[0-9wubrgc]\})+)$/))f2.push('N:kk,'+lcost(q[1].toUpperCase())+',m','e:cp,S,kk');else if(q=w.match(/^(multi)?kicker[ —]*((?:\{[^}]+\})+)$/))f2.push(`N:kk,${lcost(q[2].toUpperCase())},${q[1]?'m':''}`);else if(w==='exalted')f2.push('k=Creature?al:p,1,1,,J');else if(w==='skulk')f2.push('N:ub,>');else if(q=w.match(/^suspend (\d+)\s*[—-]\s*((?:\{[0-9wubrgc]\})+)$/))f2.push(`y${lcost(q[2].toUpperCase())}|:sus,${q[1]}`);else if(w==='rebound')f2.push('N:rbd');else if(q=w.match(/^evoke ((?:\{[^}]+\})+)$/))f2.push(`N:aw,${lcost(q[1].toUpperCase())}|,ev`,'e?ev:ss');else if(q=w.match(/^soulshift (\d+)$/))f2.push(`dS:h,1,Spirit.lt${+q[1]+1},h`);else if(q=w.match(/^bloodthirst (\d+)$/))f2.push(`N?odd:e,${q[1]}`);else if(w==='living weapon')f2.push('e:lw');else if(q=w.match(/^overload[ —]*((?:\{[^}]+\})+)$/)){/* overload: the spell's text with "target" changed to "each" */const c=lcost(q[1].toUpperCase()),B=lines.filter(x=>x!==l&&!/^Overload/i.test(x));const e=spell&&B.length?leff(B.join(' ').replace(/\btarget\b/g,'each').replace(/\bTarget\b/g,'Each')):null;if(!e?.ok||e.pay||/X/.test(c)){ok=0;break}f2.push(...e.fx.map(x=>'o'+c+':'+x))}else if(w==='for mirrodin!')f2.push('e:lw,{Rebel~2/2~R~~Token Creature Rebel');else if(q=w.match(/^buyback[ —]*((?:\{[^}]+\})+)$/))f2.push(`N:kk,${lcost(q[1].toUpperCase())},b`);else if(q=w.match(/^entwine[ —]*((?:\{[^}]+\})+)$/))f2.push(`N:kk,${lcost(q[1].toUpperCase())},e`,'N:mx,e');else if(q=w.match(/^dash[ —]*((?:\{[^}]+\})+)$/))f2.push(`N:aw,${lcost(q[1].toUpperCase())}|,dash`);else if(w==='daybound')f2.push('N:dbd');else if(w==='nightbound')f2.push('N:nbd');else if(q=w.match(/^(morph|megamorph|disguise)[ —]*((?:\{[^}]+\})+)$/))f2.push(`N:mph,${lcost(q[2].toUpperCase())},${q[1]==='megamorph'?'m':q[1]==='disguise'?'d':''}`);else if(q=w.match(/^cumulative upkeep ((?:\{[0-9wubrg]\})+)$/))f2.push('N:cu,'+lcost(q[1].toUpperCase()));else if(q=w.match(/^bushido (\d+)$/))f2.push(`bk:b,${q[1]},${q[1]},`,`bl:b,${q[1]},${q[1]},`);else if(q=w.match(/^echo[ —]*((?:\{[^}]+\})+)$/))f2.push('N:ec,'+lcost(q[1].toUpperCase()));else if(w==='extort')f2.push('c=~(WB)|:L,1,O','c=~(WB)|:H,fo');else if(w==='evolve')f2.push('n=Creature?evo:P,1,S');else if(w==='exploit')f2.push('e~|&S!Creature!1:?');
        else if(w==='cascade')f2.push('cs:dc,'+Math.max(0,parseCost(d.cost||'').cmc-1));else if(q=w.match(/^affinity for (.+)$/)){const n=lnp(q[1]);n?f2.push('N:r,n'+n.flt):bad=1}
        else if(q=w.match(/^annihilator (\d+)$/))f2.push(`k:E,caepl,${q[1]},F`);else if(q=w.match(/^afterlife (\d+)$/))f2.push(`dS:O,${q[1]},${tokSpec('Spirit','1/1','WB','F','Token Creature Spirit')},Y`);else if(q=w.match(/^fabricate (\d+)$/))f2.push(`e:O,${q[1]},${tokSpec('Servo','1/1','','','Token Artifact Creature Servo')},Y`);
        else if(q=w.match(/^afflict (\d+)$/))f2.push(`k:L,${q[1]},F`);else if(w==='battle cry')f2.push('k:B,1,0,');else if(w==='assist');else if(w==='melee')f2.push('k:p,mel,mel,,J');else if(w==='dethrone')f2.push('k?dth:P,1,S');else if(w==='riot')f2.push('e:P,1,S');else if(/^enchant (creature|permanent)/.test(w))f2.push('N:K,+');else if(/^enchant (?:forest|island|mountain|plains|swamp)$/.test(w))f2.push('N:K,l,,,,'+w[8].toUpperCase()+w.slice(9));else if(/^enchant land/.test(w))f2.push('N:K,l');else if(/^enchant (player|opponent)/.test(w))f2.push('N:K,P');else if(/^enchant /.test(w)&&enchantScope(w0.trim().slice(8)))f2.push('N:K,+');else{ok=0;break}}
      if(ok){kw+=k2;if(f2.length){fx.push(...f2);ab.push({tr:f2.map(x=>x.split(':')[0].replace(/[=?~].*$/,'')),fx:f2,ok:1,txt:l})}if(bad)un.push(l);continue}
      if(l.split(' ').length<6&&!/\.$/.test(l)){un.push(l);continue}}
    // chapters and loyalty
    if(m=l.match(/^((?:I|II|III|IV|V|VI)(?:, (?:I|II|III|IV|V|VI))*) — (.+)$/)){const e=leff(m[2]);add(m[1].split(', ').map(x=>'C'+({I:1,II:2,III:3,IV:4,V:5,VI:6})[x]),e,l);continue}
    if(m=l.match(/^\[?([+−-]?)(\d+|X)\]?: (.+)$/)){const e=leff(m[3]);add(['L'+(m[1]==='−'||m[1]==='-'?'-':'+')+m[2]],e,l);continue}
    if(/^(?:At the beginning of your upkeep|When ~ enters), sacrifice (?:it|~|him|her) unless you /.test(l)||/^Whenever ~ deals damage, you gain that much life.$/.test(l)||/^When you control no (?:other )?(Plains|Islands|Swamps|Mountains|Forests|artifacts|creatures|enchantments), sacrifice ~\.$/.test(l)){const st=lstat(l,d);if(st){if(st.kw)kw+=st.kw;fx.push(...st.fx||[]);ab.push({tr:['N'],fx:st.fx||[],ok:1,txt:l,kw:st.kw});continue}}
    if(m=l.match(/^~ enters with (your choice of .+ counter) on it\.?$/i)){const r=lckw(`put ${m[1]} on ~`);if(r){add(['e'],{fx:[r[0].replace(/,c$/,',e')],ok:1},l);continue}}
    // clones: "You may have ~ enter as a copy of any creature on the battlefield[, except …]." The exception stays a prompt.
    if(m=l.match(/^You may have ~ enter as a copy of (any (?:artifact or creature|nonland permanent|permanent|artifact|enchantment|land|artifact or enchantment) on the battlefield|a creature or planeswalker you control|any creature on the battlefield|(?:a|any) creature you control|(?:a|any) creature an opponent controls|any ([A-Z][a-z]+) creature on the battlefield|a creature you control with power (\d+) or greater)(?:,? except (.+?))?\."?$/)){const AF={'artifact or creature':'Artifact/Creature','nonland permanent':'nonLand','permanent':'perm','artifact':'Artifact','enchantment':'Enchantment','land':'Land','artifact or enchantment':'Artifact/Enchantment'}[(m[1].match(/^any (.+) on the battlefield$/)||[])[1]];const F=AF||(/creature or planeswalker/.test(m[1])?'Creature.mine/Planeswalker.mine':'Creature'+(m[2]?'.'+m[2]:/you control/.test(m[1])?'.mine':/opponent/.test(m[1])?'.opp':'')+(m[3]?'.pw'+m[3]:'')),L=['e:cln,'+F];if(m[4])L.push('e:?,Except '+m[4].replace(/,/g,'‚')+(/"$/.test(l)?'."':'.'));fx.push(...L);ab.push({tr:['e'],fx:L,ok:m[4]?0:1,txt:l});if(m[4])un.push(l);continue}
    if(/^Whenever .+? for (?:mana|\{C\})[ ,].*\badds? /.test(l)){
      // the additional mana is a rule of its own (a mana ability); what else happens stays a trigger
      const w=l.replace(/\.$/,''),h=w.match(/^(Whenever .+?), (if ~ is tapped, )?(that player adds one mana of any type that land produced)(?:, and ~ (deals \d+ damage to )the player|\. Then that land (deals \d+ damage to )that player|\. (That land doesn't untap during its controller's next untap step))$/);
      const q=w.match(/^(.+), if there are (\w+) or more (\w+) counters on ~, (add an additional .+)$/),st=lrule24(h?h[1]+', '+h[3]:q?q[1]+', '+q[4]:w,d);
      let g=st?.fx;
      if(g&&q)g=g.map(x=>x.replace(/^N:/,`N?cn!${q[3]}!${ln(q[2])}:`));
      if(g&&h){
        const tr=ltrig(h[1].replace(/^Whenever /,'')),b=h[6]?'sj,f':`L,${(h[4]||h[5]).match(/\d+/)[0]},X,d`;
        g=tr&&/^tmA=/.test(tr[0])?[...h[2]?g.map(x=>x.replace(/^N:/,'N?^untapped:')):g,...tr.map(t=>t+(h[2]?'?^untapped':'')+':'+b)]:null}
      if(g){fx.push(...g);ab.push({tr:['N'],fx:g,ok:1,txt:l});continue}}
    // triggers
    if(spell&&/^At the beginning of your next (?:upkeep|main phase), /.test(l)){const e=leff(l);if(e.ok){add(['S'],e,l);continue}}
    if(m=l.match(/^(?:When|Whenever|At) (.+?), (.+)$/)){let cut=m[1],rest=m[2],tr=ltrig(cut);if(tr&&/^c=.*\.(?:pw|mv)\d+$/.test(tr[0])&&/^(?:you may )?exile ~ from your graveyard/i.test(rest))tr=null; // the card works from the graveyard (database rule cA=…)
      if(!tr){const k=l.replace(/^(When|Whenever|At) /,'');for(let p=k.indexOf(', ',cut.length+2);p>0&&p<160&&!tr;p=k.indexOf(', ',p+1)){tr=ltrig(k.slice(0,p));if(tr)rest=k.slice(p+2)}}
      if(tr&&tr.length===1&&/^c=(Instant|Sorcery|Instant\/Sorcery|Instant\.\w+\/Sorcery\.\w+)$/.test(String(tr[0]).split(/[?~]/)[0])){const o1=/(This ability triggers|Do this) only once each turn\./i.test(rest),rr=rest.replace(/\s*(This ability triggers|Do this) only once each turn\./gi,'').trim();if(/^(?:you may )?copy (?:it|that spell)(?:(?:\.| and) you may choose new targets for the copy)?\.?$/i.test(rr)){add(tr,{fx:['cs'],ok:1,cnd:o1?'?o1':''},l);continue}{const n=rr.match(/^copy (?:it|that spell) (twice|three times)(?:\. you may choose new targets for the copies)?\.?$/i);if(n){add(tr,{fx:['cs,,'+(/twice/i.test(n[1])?2:3)],ok:1,cnd:o1?'?o1':''},l);continue}}{const pm=rr.match(/^(you may (?:pay (?:\{[^}X]+\})+|sacrifice an? \w+))\. If you do, copy (?:it|that spell)(?:\.? (?:and )?you may choose new targets for the copy)?\.?$/i),pe=pm&&leff(pm[1]+'. If you do, draw a card');if(pe?.ok&&pe.pay&&!/x/.test(pe.pay)){add(tr,{fx:['cs'],ok:1,pay:pe.pay,cnd:o1?'?o1':''},l);continue}}/* "you may pay {3}. If you do, copy that spell" (Mirari) */} // a cast trigger that copies the spell (it is still on the stack)
      /* "Whenever a creature you control enters, (you may [pay {1}. If you do,]) attach ~ to it" (request 119) */if(tr&&tr.every(x=>/^nA?(?:=|$)/.test(x))){const am=rest.match(/^(?:(you may )(?:pay ((?:\{[^}]+\})+)\. If you do, )?)?attach ~ to (?:it|that creature)\.?$/i);if(am){add(tr,{fx:['atl,S'],ok:1,pay:am[1]?'~'+(am[2]?lcost(am[2]):'')+'|':''},l);continue}}
      if(tr)[tr,rest]=attackedText(tr,rest);
      if(tr){if(/^(?:uA|uO|zA|zO|C|cA|wO|wA|drA|drO)(?![a-zA-Z])/.test(tr[0])&&tr.length===1)rest=rest.replace(/\b(deals \d+ damage) to them(?=[.,]|$)/,'$1 to that player');const w=lbody(tr,rest);if(w){if(w.fx){add(tr,w,l);continue}rest=w.t}}
      if(tr&&/^When ~ (?:dies|is put into (?:a|your) graveyard)/.test(l))rest=rest.replace(/^((?:you may )?exile) it\. (?=When you do)/i,'$1 ~. ');
      if(tr){EPX=/^At the beginning of each (?:other )?(?:player|opponent)'s /i.test(l);const e=leff(rest);EPX=0;if(/return ~ from your graveyard to your hand/.test(rest))e.fx=e.fx.map(x=>x==='i'?'bre,h':x);add(tr,e,l)}else un.push(l);continue}
    // activated abilities
    // "{cost}, Discard ~: …" (channel and similar) is activated from the hand: trigger y…
    if((m=l.match(/^((?:\{[^}]+\})+), Discard ~: (.+)$/))){const c=lac(m[1]);if(c&&c[0]==='a'&&!/x/.test(c.split('|')[1]||'')){add(['y'+c.slice(1)],leff(m[2]),l);continue}}
    if((m=l.match(/^([^".]+?): (.+)$/))){let c=lac(m[1]);if(c){
      if(/^a/.test(c)&&/ Activate only if ~ is in your graveyard\.$/.test(m[2])){c='g'+c.slice(1);m[2]=m[2].replace(/ Activate only if ~ is in your graveyard\.$/,'')}
      // "Spend this mana only to cast X spells": restriction N:mrs,FILTER (only when it is the card's one mana ability)
      if(/Spend this mana only/i.test(m[2])){const rx=m[2].match(/^(Add .+?)\. Spend this mana only to cast (?:an? )?(.+?) spells?(?:,? or (?:to )?activate (?:an ability|abilities)(?: (?:of|from) (?:an? )?(.+?))?)?\.?$/i);{let F=null,AB='',rx2='';const AL=lines.filter(x=>/^[^".]+: Add /.test(x)),CC=AL.length===2&&AL.some(x=>x!==l&&/^\{T\}: Add \{C\}\.$/.test(x))&&/^\{T\}: Add (one mana of any color|\{[WUBRG]\})\./.test(l);if(rx?.[3]){const y=rx[3].match(/^(\w+) or (chosentype )?\1 card$/);if(y)rx[3]=(y[2]||'')+y[1]} // "a creature or creature card of the chosen type": the same kind, on the battlefield or not
      if(rx&&(AL.length===1||CC)&&/T/.test(c.split('|')[1]||'')&&!/[&xQs]/.test(c)&&!/for each|equal|where|\bX\b/i.test(rx[1]))if(!/chosen|commander|kicked| with | from |\bspell\b|equip/i.test(rx[2].replace(/^chosentype /,''))&&!/chosen|equip|card/i.test((rx[3]||'').replace(/^chosentype /,''))){const q=lnp(rx[2].replace(/ and /,' or ')+' card');if(q&&!/[!:;,]/.test(q.flt)&&q.flt!=='Card')F=q.flt}
        // "… or activate abilities (of the same kind)": activations may use it too (* any ability, or the same filter for the source)
        if(F!=null&&/ or (?:to )?activate /.test(rx[0])){const st=x=>x.toLowerCase().replace(/ sources?$/,'').replace(/s$/,'');if(!rx[3])AB='*';else if(st(rx[3])===st(rx[2]))AB=F;else F=null}
        // lists of types and "only to activate abilities [of KIND]" ("-" = no spell at all)
        if(F==null&&(AL.length===1||CC)&&/T/.test(c.split('|')[1]||'')&&!/[&xQs]/.test(c)){const r2=lonly(m[2]);if(r2){F=r2.F;AB=r2.AB;rx2=r2.add}}
        if(F==null){un.push(l);continue}const MR='N:mrs,'+F+(AB||CC?','+AB:'')+(CC?',C':'');fx.push(MR);ab.push({tr:['N'],fx:[MR],ok:1,txt:l+' '});m[2]=rx2||rx[1]}}
      /* a rider after the mana ("Add {B}. You gain 1 life.") runs when it is tapped for mana (tm), or stays a prompt */let rd=null,m2=m[2];{const z=m2.match(/^(Add [^.]+?)\. (.+?)\.?$/);if(z&&!/^(Spend this mana|\()/.test(z[2])){rd=z[2];m2=z[1]}}const MRD=()=>{if(!rd)return;const ins=rd.match(/^If (.+?), add ((?:\{[WUBRGC]\})+|(?:one|two|three|four|five|six) (?:\{[WUBRGC]\}|mana of any one color|mana of that type)) instead$/);if(ins){ // N:mif,CONDITION,COLORS,AMOUNT
        const urza=ins[1].match(/^you control an Urza's (Mine|Power-Plant|Tower) and an Urza's (Mine|Power-Plant|Tower)$/),q=urza?`ctl!${urza[1]}!1&ctl!${urza[2]}!1`:/^you played a land this turn$/.test(ins[1])?'^lp0&my':/^you have the initiative$/.test(ins[1])?'hini':/^you've completed a dungeon$/.test(ins[1])?'dgn':lasl(ins[1]);
        const pips=[...ins[2].matchAll(/\{(.)\}/g)].map(x=>x[1]),n=/^\{/.test(ins[2])?pips.length:ln(ins[2].split(' ')[0]),cols=/any one color/.test(ins[2])?'WUBRG':[...new Set(pips)].join('');
        if(q&&n&&!/[;:,?~]/.test(q)&&lines.filter(x=>/^[^".]+: Add /.test(x)).length===1){const F=`N:mif,${q},${cols},${n}`;fx.push(F);ab.push({tr:['N'],fx:[F],ok:1,txt:rd});return}un.push(rd+'.');return}if(/^Activate /.test(rd)){/* "Activate only if you control an Island or a Swamp" (Verges, Mox Opal): N:mq,CONDITION[,color the other ability adds] */const aq=rd.match(/^Activate only if you control (a|an|one|two|three|four|five) (.+)$/);if(aq){const q=lnp(aq[2].replace(/\b(?:an?) /g,'')),AL=lines.filter(x=>/^[^".]+: Add /.test(x)),oth=AL.filter(x=>x!==l);let fb=null;if(AL.length===2&&oth.length===1){const g=oth[0].match(/^\{T\}: Add \{([WUBRGC])\}\.$/);fb=g?g[1]:null}if(q&&q.flt&&q.who==='A'&&!q.other&&!/[!:;,]/.test(q.flt)&&(AL.length===1||fb)){const F=`N:mq,ctl!${q.flt}!${ln(aq[1])||1}${fb?','+fb:''}`;fx.push(F);ab.push({tr:['N'],fx:[F],ok:1,txt:rd});return}}/* any other condition, on the one mana ability of the card (Mox Opal) */{const qc=rd.match(/^Activate only if (.+)$/),q=qc&&lasl(qc[1]);if(q&&!/[;:,?~]|^o1/.test(q)&&!/^you have max speed/.test(qc[1])&&lines.filter(x=>/^[^".]+: Add /.test(x)).length===1){const F='N:mq,'+q;fx.push(F);ab.push({tr:['N'],fx:[F],ok:1,txt:rd});return}}un.push(rd+'.');return}if(/^~ deals 1 damage to you$/.test(rd)){mana=mana.replace(/:([^:]*)$/,(x,f)=>':'+(f.includes('d')?f:f+'d'));return}if(/^~ doesn't untap during your next untap step$/.test(rd)&&!/\{C\}/.test(m2)&&lines.filter(x=>/^[^".]+: Add /.test(x)).every(x=>x===l||/^\{T\}: Add \{C\}\.$/.test(x))){mana=mana.replace(/:([^:]*)$/,(x,f)=>':'+(f.includes('z')?f:f+'z'));return}const e=leff(rd);if(e.ok&&!e.cnd&&!e.pay&&lines.filter(x=>/^[^".]+: Add /.test(x)).length===1)add(['tm'],e,l);else un.push(rd+'.')};
      /* request 91: "{1}, {T}: Add one mana of any color" (or of the colors it names) turns one mana into another, WUBRG:1-1: plus the color of a plain "{T}: Add {C}" */
      if(c==='a1|T'&&!rd&&/^Add (?:one mana of any color|\{[WUBRG]\}(?:(?:, \{[WUBRG]\})*,? or \{[WUBRG]\})?)\.?$/.test(m2)){const AL=lines.filter(x=>/^[^".]+: Add /.test(x)),p1=AL.map(x=>x.match(/^\{T\}: Add \{([WUBRGC])\}\.$/)).find(Boolean);if(AL.length===1||AL.length===2&&p1){mana=(/any/.test(m2)?'WUBRG':[...m2.matchAll(/\{(.)\}/g)].map(x=>x[1]).join(''))+':1-1:'+(p1?p1[1]:'');ab.push({tr:['mana'],fx:[],ok:1,txt:l});continue}}
      /* "When you spend this mana to cast a Dragon spell, scry 2": msp=FILTER, only when it is the card's one mana ability */
      if(rd){const sp=rd.match(/^When (?:you spend this mana|that mana is spent) to cast (?:a|an) (.+?)(?: spell( with .+?)?)?, (.+)$/i);if(sp){const e=/\b(?:it|that spell|that creature|that card)\b/i.test(sp[3])?null:leff(sp[3]+'.'),mv=sp[1].match(/^spell with mana value (\d+) or greater$/),q=mv?{flt:'mv'+mv[1],who:'A'}:lnp((sp[1]==='spell'?'':sp[1]+' ')+'card'+(sp[2]||''));
        if(lines.filter(x=>/^[^".]+: Add /.test(x)).length===1&&e?.ok&&!e.pay&&q&&q.flt&&q.flt!=='Card'&&q.who==='A'&&!q.other&&!/[!:;,?~]/.test(q.flt)){add(['msp='+q.flt.replace(/\.Card$|^Card\./,'')],e,l);rd=null}}}
      const ma=m2.match(/^Add (.+?)\.?$/);if(ma&&!/any player may activate/i.test(m2)&&/T/.test(c.split('|')[1])&&!/[&xQ]/.test(c)){const s=ma[1],a=[...s.matchAll(/\{(.)\}/g)].map(x=>x[1]),or=/ or |any (one )?color|any combination|commander's color|chosen color/i.test(s);let n=or||!a.length?(/^(two|three)/i.test(s)?ln(s.split(' ')[0]):1):a.length;const cl=/any|commander's|chosen/i.test(s)?'WUBRG':[...new Set(a)].join('');n-=parseCost(c.slice(1).split('|')[0]).cmc;if(cl&&n>0&&!/for each|equal/.test(s)){const b=mana?mana.split(':'):['','0',/of any one color/i.test(s)&&n>1?'u':!or&&a.length>1&&new Set(a).size===a.length&&n===a.length?'e':''];if(mana&&/of any one color/i.test(s)&&n>1&&c==='a|T'){const F='N:mro,WUBRG,'+n+',,,one';fx.push(F);ab.push({tr:['mana'],fx:[],ok:1,txt:l});MRD();continue}if(!mana&&c==='a1|T'&&!or&&a.length===2&&a[0]!==a[1]){mana=cl+':2-1:e';ab.push({tr:['mana'],fx:[],ok:1,txt:l});MRD();continue}mana=[...new Set(b[0]+cl)].join('')+':'+Math.max(+b[1],n)+':'+(mana?b[2].replace(/^[ue]/,''):b[2])+(!/s/.test(b[2])&&!(mana&&b[2].replace(/^[ue]/,''))&&/s/.test(c.split('|')[1])?'s':'');ab.push({tr:['mana'],fx:[],ok:1,txt:l});MRD();continue}if(cl&&n<=0){ab.push({tr:['mana'],fx:[],ok:1,txt:l});MRD();continue}}
        {/* "Activate only twice each turn" / "no more than twice each turn": N:limit,<activation>,twice (request 32) */let tw=0;const m2=m[2].replace(/\s*Activate (?:only|no more than) twice each turn\.\s*$/,()=>{tw=1;return''});const ar=lactr(m2);if(ar===null||ar.c&&!/^[ag]/.test(c)){add([c],{fx:[QT(m[2])],ok:0},l);continue}const q=ar.c?'?'+ar.c:'';if(tw||lim){if(!/^a/.test(c)||tw&&lim){add([c],{fx:[QT(m[2])],ok:0},l);continue}const L='N:limit,'+c+q+','+(lim||'twice');fx.push(L);ab.push({tr:['N'],fx:[L],ok:1,txt:l})}
          const g=ar.t.match(/^Return ~ from your graveyard to the battlefield( tapped)?( with a finality counter on it)?\.$/);if(g&&/^[ag]/.test(c)){add(['g'+c.slice(1)+q],{fx:['bre,0,'+(g[1]?'t':'')+(g[2]?',f':'')],ok:1},l);continue}
          const e=leff(ar.t);add([(/^[ag]/.test(c)&&e.ok&&e.fx.some(x=>/^bre,/.test(x)||/^tlb,\d$/.test(x)&&/~ from your graveyard/.test(ar.t))?'g'+c.slice(1):c)+q],e,l)}}else un.push(l);continue}
    if(m=l.match(/^(?:[A-Z][\w' ]+ \u2014 )?As an additional cost to cast ~, you may ((?:sacrifice|tap|exile|discard) any number of [^.]+)\. ~ costs \{(\d)\} less to cast for each \w+ (?:sacrificed|tapped|exiled|discarded) this way\.$/)){const c=lac(m[1]);LVAR='';if(c&&/^a\|&/.test(c)){const F='N:ac,'+c.slice(1).replace(/!x(?=!|$)/,'!x-'+m[2]);fx.push(F);ab.push({tr:['N'],fx:[F],ok:1,txt:l});continue}un.push(l);continue}
    if(!spell&&!/\bLand\b/.test(d.t)){const ac=l.match(/^As an additional cost to cast ~, (.+?)\.$/i);if(ac){const op=ac[1].match(/^(.+) or pay ((?:\{[0-9WUBRGC]\})+)$/),c=lac(op?op[1]:ac[1]),M=op?','+op[2].match(/\{[^}]+\}/g).map(lcost).join(''):'';if(c&&!/x/.test(c.split('|')[1].split('&')[0])&&c.startsWith('a|')&&!(/&V!/.test(c)&&lines.some(x=>/revealed|card you revealed|that card/i.test(x)))){fx.push('N:ac,'+c.slice(1)+M);ab.push({tr:['N'],fx:['N:ac,'+c.slice(1)+M],ok:1,txt:l});continue}un.push(l);continue}}
    if(spell){const ac=l.match(/^As an additional cost to cast ~, (.+?)\.$/i);if(ac){const op=ac[1].match(/^(.+) or pay ((?:\{[0-9WUBRGC]\})+)$/),c=lac(op?op[1]:ac[1]),M=op?','+op[2].match(/\{[^}]+\}/g).map(lcost).join(''):'';if(c&&!/x/.test(c.split('|')[1].split('&')[0])&&c.startsWith('a|')&&!(/&V!/.test(c)&&lines.some(x=>/revealed|card you revealed|that card/i.test(x)))){fx.push('N:ac,'+c.slice(1)+M);ab.push({tr:['N'],fx:['N:ac,'+c.slice(1)+M],ok:1,txt:l});continue}un.push(l);continue}if(/^(~ costs|~ has flash as long as |If |Cast )/i.test(l)){const st=lstat(l,d);if(st?.fx){fx.push(...st.fx);ab.push({tr:['N'],fx:st.fx,ok:1,txt:l})}else{const e=/^If /.test(l)?leff(l):null;if(e?.ok&&e.cnd||e&&!e.ok)add(['S'],e,l);else un.push(l)}continue}if(/^~ can't be countered/.test(l)){kw+='U';continue}
      // "Choose a creature type. …": the type is chosen with the spell (cty) and stands in for @ while it resolves; only effects that happen at once
      {const cm=l.match(/^Choose a creature type\. (.+)$/);if(cm){const r=cm[1].replace(/\b(creatures?|permanents?) (you|they) control of (?:the chosen|that) type\b/g,'chosentype $1 $2 control').replace(/\b(creatures?|permanents?|creature cards?) of (?:the chosen|that) type\b/g,'chosentype $1');
        const e=/chosen type|that type/.test(r)?null:leff(r);if(e?.ok&&!e.pay&&e.fx.some(f=>f.includes('@'))&&!e.fx.some(f=>/^(B|p|A|N|xe|an),/.test(f))){add(['S'],{...e,fx:['cty',...e.fx]},l);continue}add(['S'],{fx:[QT(l)],ok:0},l);continue}}
      const e=leff(l);add(['S'],e,l);continue}
    const st=lstat(l,d);if(st){if(st.kw)kw+=st.kw;if(st.fx?.length)fx.push(...st.fx);ab.push({tr:['N'],fx:st.fx||[],ok:1,txt:l,kw:st.kw})}else{un.push(l);ab.push({tr:['N'],fx:[],ok:0,txt:l})}
  }
  for(const[a,b]of[['Plains','W'],['Island','U'],['Swamp','B'],['Mountain','R'],['Forest','G']])if(/\bLand\b/.test(d.t)&&d.t.split(' ').includes(a)){const q=mana?mana.split(':'):['','1',''];if(!q[0].includes(b))mana=q[0]+b+':'+q[1]+':'+q[2]}
  if(fx.some(x=>/:!{0,2}qc|^N[^:]*:e,[^,]+,qc|^a[^:]*Q\d/.test(x))){const K=[...new Set([...o.matchAll(/\b([a-z]+) counters?\b/g)].map(x=>x[1]).filter(x=>!/^(a|one|two|three|four|five|six|more|of|x|those|the|these|additional|all|that|many|no|any|another|loyalty|each|poison)$/.test(x)&&!CTG.test(lck(x)||'x')))];if(K[0]&&!fx.some(x=>x.startsWith('N:qn')))fx.push('N:qn,'+K[0])}
  if(BKL){let k='',g=[],ok=true;for(const l of BKL){const w=l.split(/, /).map(x=>LK[x.toLowerCase()]);if(w.every(Boolean)){k+=w.join('');continue}const a=ab.filter(x=>x.txt.trim()===l&&x.ok);if(!a.length||un.includes(l)){ok=false;break}for(const x of a)g.push(...x.fx)}
    if(ok&&!g.some(x=>/[@^]/.test(x))){const F=`e:bku,${BKN},${k},${g.map(x=>x.replace(/,/g,'@')).join('^')}`;fx.push(F);ab.push({tr:['e'],fx:[F],ok:1,txt:'Backup '+BKN})}else un.push('Backup '+BKN)}
  if(/\b(?:It|They|it|they|that creature|those creatures) can't be regenerated\b/.test(o)&&fx.some(x=>/:!*[KWE],/.test(x)))fx.push('N:nrg'); // what this card destroys can't be regenerated
  {const at=x=>/@/.test(x.slice(x.indexOf(':')));for(let k=0;k<fx.length;k++)if(/^[^:]*\?ob:/.test(fx[k])&&at(fx[k]))fx[k]=fx[k].replace('?ob:',':'); // "that many": counted per creature instead
   for(const a of ab)if(a.fx?.some(at)){a.fx=a.fx.map(x=>x.replace('?ob:',':'));a.tr=a.tr.map(t=>t.replace(/\?ob$/,''))}}
  /* "… 2 damage … If C, … 3 damage instead.": the same effect with other numbers, under the condition C and its opposite */
  {const NWD={two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10},nums=t=>[...t.replace(/−/g,'-').matchAll(/(?<![\w{])([+-]?)(\d+|two|three|four|five|six|seven|eight|nine|ten)(?![\w}])/g)].map(m=>/^\d+$/.test(m[2])?+m[2]:NWD[m[2]]),
    ccnd=C=>/^(?:~|it|this spell) was kicked$/i.test(C)?'kik':lasl(C),addC=(k,c)=>{const i=k.search(/~/),h=i<0?k:k.slice(0,i),r=i<0?'':k.slice(i);return(h.includes('?')?h+'&'+c:h+'?'+c)+r},
    swap=(old,s1,s2,c)=>{const A=nums(s1),B=nums(s2);if(!A.length||A.length!==B.length||!c||c.includes('&'))return null;/* only the numbers may change: a word the first version lacks ("and gains indestructible") is not read */{const W=t=>t.toLowerCase().replace(/[^a-z~' ]/g,' ').split(/\s+/).filter(Boolean),S1=new Set(W(s1)),OK=new Set(['that','it','its','those','they','them','instead','creature','creatures','player','permanent','planeswalker','or','and','the','this','spell','a','an','to','damage','deals','gets','until','end','of','turn','life','card','cards','counter','counters','on','you','two','three','four','five','six','seven','eight','nine','ten','with','~']);if(W(s2).some(w=>!S1.has(w)&&!OK.has(w)))return null}const M={};for(let j=0;j<A.length;j++){if(M[A[j]]!=null&&M[A[j]]!==B[j])return null;M[A[j]]=B[j]}if(Object.keys(M).every(k=>M[k]===+k))return null;
      const cnt={};for(const v of A)cnt[v]=(cnt[v]||0)+1;const seen={},hp=x=>{const b=x.slice(x.indexOf(':')+1).split(',');return d=>b.some(z=>z===('#'+d)||z===('-'+d))};for(const x of old){const b=x.slice(x.indexOf(':')+1);if(/[@^]/.test(b))return null;const h=hp(x);for(const z of b.split(',')){const q=z.match(/^([#-]?)(\d+)$/);if(q&&M[q[2]]!=null&&(q[1]||!h(q[2])))seen[q[2]]=(seen[q[2]]||0)+1}}
      for(const k in M)if(M[k]!==+k&&(seen[k]||0)!==cnt[k]&&!(seen[k]&&cnt[k]%seen[k]===0&&/\/[+-]?\d/.test(s1)))return null;
      const nw=old.map(x=>{const i=x.indexOf(':'),h=hp(x);return addC(x.slice(0,i),c)+':'+x.slice(i+1).split(',').map(z=>z.replace(/^([#-]?)(\d+)$/,(w,g,d)=>M[d]!=null&&M[d]!==+d&&(g||!h(d))?g+M[d]:w)).join(',')});const R=[...old.map(x=>{const i=x.indexOf(':');return addC(x.slice(0,i),'^'+c)+x.slice(i)}),...nw];
      /* a trigger decides "If C, … instead" when it resolves, once for both versions (The Destined Warrior, request 220); with a target both versions would ask for one, so those keep the old way */return/^kik|^(?:coin|won|lost)/.test(c)||!R.every(x=>/^[^:]*:(?:B,|H,|O,|m$|L,[^,]*,[OYA]\b|D,[^,]*,[YA]\b|P,[^,]*,[SA](?:,|$))/.test(x))?R:R.map(x=>/^[SNLaoqG]/.test(x)?x:x.replace(/^([^:?]*)\?(\^?)([^:&~>]+)(?=[:~])/,'$1?>$2#$3'))};
    for(let i=0;i<ab.length;i++){const a=ab[i],Q=a.fx.filter(x=>/^[^:]*:\?,/.test(x));if(Q.length!==1||!/\binstead\b/.test(a.txt))continue;let old,s1,s2,c,m;
      if(a.fx.length>1&&(m=a.txt.match(/^(.+?\.) (?:If ([^,]+), (.+?) instead|(.+?) instead if (.+?))\.?$/))){old=a.fx.filter(x=>x!==Q[0]);s1=m[1];s2=m[3]||m[4];c=ccnd(m[2]||m[5]);const k0=Q[0].slice(0,Q[0].indexOf(':'));if(old.some(x=>x.slice(0,x.indexOf(':'))!==k0))continue}
      else if(a.fx.length===1&&i>0&&ab[i-1].ok&&(m=Q[0].match(/^([^:]*)\?([^:&~]+)(~[^:]*)?:\?,(.+?) instead\.?$/))&&!/\bif\b/i.test(m[4])){const p=ab[i-1];old=p.fx;s1=p.txt;s2=m[4];c=m[2];const k0=m[1]+(m[3]||'');if(old.some(x=>x.slice(0,x.indexOf(':'))!==k0))continue}
      else if(a.fx.length===1&&i>0&&ab[i-1].ok&&(m=Q[0].match(/^([^:?]*):\?,(?:[A-Z][\w' ]+ — )?(.+?) instead if (.+?)\.?$/))){const p=ab[i-1];old=p.fx;s1=p.txt;s2=m[2];c=ccnd(m[3]);if(old.some(x=>x.slice(0,x.indexOf(':'))!==m[1]))continue}
      else continue;
      const r=swap(old,s1,s2,c);if(!r)continue;const all=[...old,Q[0]];const at=fx.indexOf(old[0]);for(const x of all){const j=fx.indexOf(x);if(j>=0)fx.splice(j,1)}fx.splice(Math.max(0,Math.min(at,fx.length)),0,...r);
      if(a.fx.length===1){ab[i-1]={...ab[i-1],fx:r.slice(0,old.length)};ab[i]={...a,fx:r.slice(old.length),ok:1}}else ab[i]={...a,fx:r,ok:1};const u=un.indexOf(a.txt);if(u>=0)un.splice(u,1)}}
  /* "S1. If C, S2.": the second sentence under its condition (Hurloon Battle Hymn: "If this spell was kicked, you gain 4 life") */
  for(let i=0;i<ab.length;i++){const a=ab[i],Q=a.fx.filter(x=>/^[^:]*:\?,/.test(x));let m;if(Q.length!==1||a.fx.length<2||/\binstead\b/.test(a.txt)||!(m=a.txt.match(/^(.+?\.) If ([^,.]+), ([^.]+\.)$/)))continue;
    const k0=Q[0].slice(0,Q[0].indexOf(':'));if(k0.includes('?')||/^[aqL]/.test(k0))continue;const old=a.fx.filter(x=>x!==Q[0]);if(old.some(x=>x.slice(0,x.indexOf(':'))!==k0))continue;
    const C=m[2];if(/^(?:it|its|that|they|their|those)\b/i.test(C)&&!/^it(?:'s| is) (?:not )?your turn$/i.test(C)&&!/^it was kicked$/i.test(C))continue;const c=/^(?:~|it|this spell) was kicked$/i.test(C)?'kik':lasl(C);if(!c||/^(?:it|that|they)\b/i.test(m[3]))continue;const r=leff(m[3]);if(!r.ok||r.pay||r.cnd||!r.fx.length||r.fx.some(x=>/^\?/.test(x)))continue;
    const nw=r.fx.map(x=>k0+'?'+c+':'+x);const at=fx.indexOf(Q[0]);if(at<0)continue;fx.splice(at,1,...nw);ab[i]={...a,fx:[...old,...nw],ok:1};const u=un.indexOf(a.txt);if(u>=0)un.splice(u,1)}
  /* the player attacked, for "that player controls" of an attack trigger */for(const L of[fx,...ab.map(x=>x.fx||[])])L.forEach((x,k)=>{if(/^k(?:[=?~][^:]*)?:!*W,[^,]*,[^,]*,X(?=,|$)/.test(x))L[k]=x.replace(/(W,[^,]*,[^,]*,)X/,'$1F')});
  /* namedSelf only exists for triggers and abilities; ~ has no power any more when it dies (op), its last known power is tp */
  for(const L of[fx,...ab.map(x=>x.fx||[])])L.forEach((x,k)=>{if(/^dS[^:]*:/.test(x))L[k]=x.replace(/([,#])op(?=,|$)/g,'$1tp')});
  // since request 62 a trigger or an ability can divide too, as the first part of its effect and outside of modes
  const divH=x=>x.slice(0,x.indexOf(':'));
  if(fx.some((x,i)=>/^[^:]*:!+divide,/.test(x)||/^(?!S)[^:]*:divide,/.test(x)&&fx.slice(0,i).some(y=>divH(y)===divH(x))||/^S[^:]*:!*U,.*namedSelf/.test(x)))un.push(lines.find(l=>/divided as you choose|named ~/i.test(l))||lines[0]);
  for(const[t,k]of LIM){const a=ab.filter(x=>x.txt.trim()===t&&x.ok&&x.fx?.length&&x.fx.every(f=>/^a/.test(f)));if(!a.length){if(!un.includes(t))un.push(t);continue}for(const g of new Set(a.flatMap(x=>x.fx.map(f=>f.split(':')[0].split('?')[0]))))fx.push(`N:limit,${g},${k}`)}
  /* on a spell oth would mean the spell itself, never an earlier target: no filter */if(spell)for(const L of[fx,...ab.map(x=>x.fx||[])])L.forEach((x,k)=>{if(/^S[^:]*:/.test(x))L[k]=x.replace(/\.oth(?=[,/.]|$)/g,'').replace(/,oth(?=,|$)/g,',')});
  /* "return a creature you control to its owner's hand" on a creature's own trigger may return ~ itself (request 47) */if(/Creature/.test(d.t)&&!/\b(?:an)?other\b/i.test(o))for(const L of[fx,...ab.map(x=>x.fx||[])])L.forEach((x,k)=>{if(/^[ue][^:]*:!*k,1,[^,;]*$/.test(x)&&!/Land/.test(x))L[k]=x+',,self'});
  if(spell&&lines.some(l=>/^Wither$/i.test(l))&&kw.includes('o')){kw=kw.replace('o','');fx.push('N:wither')}
  // N:targetLess prices one single-target K of the spell, nothing else (request 87)
  if(fx.some(x=>x.startsWith('N:targetLess,'))&&(fx.filter(x=>/^S/.test(x)&&/^S[^:]*:!*(?:[KptPJFCctdeh]|cp|ct|ut|sj)\b/.test(x)).length!==1||!fx.some(x=>/^S:K,[a-z]+,[^,]*,1(?:,|$)/.test(x))))un.push('costs less for some targets');
  /* "Artifacts, creatures and lands you control": the bare creatures in a list need their name (an empty filter part fits everything) */for(const L of[fx,...ab.map(x=>x.fx||[])])L.forEach((x,k)=>{if(/^N[^:]*:N,/.test(x)){const q=x.split(',');if(q[1].includes('/')&&q[1].split('/').includes('')){q[1]=q[1].split('/').map(y=>y||'Creature').join('/');L[k]=q.join(',')}}});
  /* two abilities that each work "only once each turn" don't use up each other: the second one counts as o1!2 */{
    const once=/([?&])o1(?=[&~:])/;let n=0;for(const x of ab)if(x.fx?.some(f=>once.test(f))){n++;if(n>1){const L=x.fx.map(f=>f.replace(once,'$1o1!'+n));x.fx.forEach((f,k)=>{const j=fx.lastIndexOf(f);if(j>=0)fx[j]=L[k]});x.fx=L}}}
  return{kw:[...new Set(kw)].join(''),fx:[...new Set(fx)],mana,un,ab}}
// static effects
// "as long as …" → condition code, or null
const lnw=x=>/^\d+$/.test(x)?+x:{a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fifteen:15,twenty:20,thirty:30,forty:40,fifty:50}[x];
// "Activate only …" after an activated ability: the condition for activating it ('' none, null not understood)
// "Any player may activate this ability (but only …)": ?any and the restriction; "their turn" is that of whoever activates it
function lactr(t){{const n=t.match(/^(.*?)\s*Any player may activate this ability(?: but only (as a sorcery|during their turn|during any upkeep step|during their draw step|during their upkeep))?\.\s*$/s);
    if(n){const k={'as a sorcery':'srs','during their turn':'my','during any upkeep step':'anyUpkeep','during their draw step':'myDraw','during their upkeep':'uky'}[n[2]];return/ Activate /.test(n[1])?null:{t:n[1],c:'any'+(k?'&'+k:'')}}}
  const m=t.match(/^(.*?)\s*Activate (?:this ability )?only ([^.]+)\.\s*$/s);if(!m)return{t,c:''};const C=[];
  const bA=/^during your turn, before attackers are declared$/; // request 88
  for(let x of m[2].split(/,? and only /)){x=x.trim();if(bA.test(x)){C.push('beforeAttack');continue}if(x==='as an instant')continue;const k={'as a sorcery':'srs','once each turn':'o1','during your turn':'my','during your upkeep':'uky','as a sorcery and only once each turn':'srs&o1'}[x];if(k){C.push(k);continue}
    const q=x.match(/^if (.+)$/),c=q&&lasl(q[1]);if(c&&!/^(o1|>)/.test(c)){C.push(c);continue}return null}
  return{t:m[1],c:[...new Set(C)].join('&')}}
function lasl(w){w=w.toLowerCase().trim().replace(/^your team controls /,'you control ');if(/^(?:~|this spell|it) was cast from a graveyard$/.test(w))return'cfg';if(w==='your library has no cards in it')return'nolib';
  /* request 285: conditions behind "Then if" */{let n;const N={a:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12},num=x=>N[x]||+x;
    if(n=w.match(/^(?:~|it) has no ([a-z]+) counters? on (?:it|~)$/))return'^cn!'+n[1]+'!1';
    if(n=w.match(/^there are (\w+) or more ([a-z]+) counters on (?:it|~)$/))return num(n[1])?'cn!'+n[2]+'!'+num(n[1]):null;
    if(n=w.match(/^(?:~|it|this creature) (attacked|didn't attack) this turn$/))return n[1]==='attacked'?'atd':'^atd';
    if(n=w.match(/^(?:~|it) has (power|toughness) (\d+) or greater$/))return'slf!'+(n[1]==='power'?'pw':'tou')+n[2];
    if(w==='an opponent has more life than you')return'mor!life';
    if((n=w.match(/^an opponent controls more (creature|artifact|enchantment)s than you$/)))return'mor!'+n[1][0].toUpperCase()+n[1].slice(1);
    if((n=w.match(/^there are (\w+) or more basic land types among lands you control$/))&&num(n[1]))return'num!domain!'+num(n[1]);
  }{const n=w.match(/^(?:~|it) (is|isn't) an? (enchantment|creature|artifact)$/);if(n)return(n[1]==='is'?'':'^')+'slf!'+n[2][0].toUpperCase()+n[2].slice(1)}{const n=LXC&&w.match(/^x is (\d+) or (?:more|greater)$/);if(n)return'x!'+n[1]}
  // lane: white-blue creatures
  // lane: black-red creatures
  // lane: green, multicolor and colorless creatures
  // lane: white, blue and black spells
  // lane: red, green and multicolor spells
  // lane: other permanents
  /* request 217 */{let m;const F=x=>{const q=lnp(x);return q&&q.who==='A'&&!q.other&&q.flt&&!/[!:;,#]/.test(q.flt)?q.flt.replace(/\.Card\b/g,''):null},f=x=>x.replace(/s$/,''),K={power:'p',toughness:'q','mana value':'m'};
    if((m=w.match(/^you control (?:a|an|the) (creature|artifact) with the (?:greatest|highest) (power|toughness|mana value)(?: among creatures on the battlefield| or tied for the (?:greatest|highest) \2)$/)))return`top!${m[1]==='artifact'?'Artifact':'Creature'}!${K[m[2]]}`;
    if(/^(?:that player|event player) has no cards in hand$/.test(w))return'^evn!evHand!1';
    if(m=w.match(/^(?:that player|event player) has (one|two|three|four|five|six|seven) or (fewer|more) cards in hand$/))return m[2]==='more'?'evn!evHand!'+lnw(m[1]):'^evn!evHand!'+(lnw(m[1])+1);
    if(/^(?:that player is|they're) the monarch$/.test(w))return'evmon';if(/^it isn't that player's turn$/.test(w))return'^evact';if(/^they control a commander$/.test(w))return'evcmd';
    if(m=w.match(/^(a player|an opponent) lost (\d+) or more life this turn$/))return(m[1]==='a player'?'plost!':'olost!')+m[2];
    if(/^an opponent is the monarch$/.test(w))return'omon';if(/^you have the initiative$/.test(w))return'hini';if(/^you have max speed$/.test(w))return'mxs';if(/^you have a full party$/.test(w))return'party';
    if(/^you've completed a dungeon$/.test(w))return'dgn';if(/^an opponent has more cards in hand than you$/.test(w))return'ohand';
    if(/^you have more life than an opponent$/.test(w))return'olifeless';if(m=w.match(/^each player has (\d+) or less life$/))return'eachlife!'+m[1];
    if(m=w.match(/^you have at least (\d+) life more than your starting life total$/))return'lfe!'+(40+ +m[1]);if(/^your life total is greater than your starting life total$/.test(w))return'lfe!41';
    if(m=w.match(/^(two|three|four) or more creatures died this turn$/))return'died!'+lnw(m[1]);
    if(m=w.match(/^you control (\w+) or more lands with different names$/))return lnw(m[1])?'num!landNames!'+lnw(m[1]):null;
    if(m=w.match(/^at least (\w+) mana was spent to cast (?:it|~|this spell)$/))return lnw(m[1])?'num!manaIt!'+lnw(m[1]):null;
    if(/^\{s\} was spent to cast (?:it|~|this spell)$/.test(w))return'num!spentSnow!1';
    if(m=w.match(/^mana from a treasure was spent to cast (?:it|~|this spell)$/))return'spentFrom!Treasure';
    if(m=w.match(/^you sacrificed an? (food|clue|treasure) this turn$/))return`num!sacMine.${cap1(m[1])}!1`;
    if(m=w.match(/^you(?:'ve)? sacrificed (one|two|three|four) or more (permanents|foods|clues|treasures|creatures|artifacts) this turn$/))return`num!sacMine.${cap1(f(m[2]))}!${lnw(m[1])}`;
    if(m=w.match(/^your devotion to (white|blue|black|red|green)(?: and (white|blue|black|red|green))? is (\w+) or greater$/)){const C={white:'W',blue:'U',black:'B',red:'R',green:'G'};return lnw(m[3])?`num!v${C[m[1]]}${m[2]?C[m[2]]:''}!${lnw(m[3])}`:null}
    if(m=w.match(/^there are no (.+) on the battlefield$/)){const k=F(f(m[1]));return k&&!/token/.test(k)?`^num!a${k}!1`:null}if(/^no creatures are on the battlefield$/.test(w))return'noc';
    if(m=w.match(/^you control an? ([a-z]+) or there(?: is|'s) an? \1 card in your graveyard$/)){const k=F(m[1]);return k?`num!sum!n${k}!g${k}!1`:null}
    if(m=w.match(/^there's an? (.+? card) in your graveyard$/)){const k=F(m[1]);return k?`gyc!${k}!1`:null}
    if(m=w.match(/^defending player controls (no|three or more|four or more) (.+)$/)){const k=F(f(m[2]));if(k)return m[1]==='no'?'^dfc!'+k:null}
    if(m=w.match(/^an opponent controls an? ([a-z]+) and you control an? ([a-z]+)$/)){const a=F(m[1]),b=F(m[2]);return a&&b?`foe!${a}!1&ctl!${b}!1`:null}
  }
  /* request 212 */{let m;const F=x=>{const q=lnp(x);return q&&q.who==='A'&&!q.other&&q.flt&&!/[!:;,#]/.test(q.flt)?q.flt.replace(/\.Card\b/g,''):null},f=x=>x.replace(/s$/,'');
    if(m=w.match(/^there are (two|three|four|five|six|seven|eight|nine|ten|twenty) or more (.+?) (on the battlefield|total in all graveyards|in all graveyards)$/)){const k=lcount(m[2]+(m[3]==='on the battlefield'?' on the battlefield':' in all graveyards'));return k&&!/[!:;,]/.test(k)?`num!${k}!${lnw(m[1])}`:null}
    if(m=w.match(/^(an opponent controls|your opponents control) (two|three|four|five|six|seven|eight|nine|ten) or more (.+)$/)){const k=F(f(m[3]));return k?m[1][0]==='a'?`foe!${k}!${lnw(m[2])}`:`num!O.${k}!${lnw(m[2])}`:null}
    if(m=w.match(/^an opponent controls at least (two|three|four|five) more (.+?) than you$/)){const k=F(f(m[2]));return k?`omore!${k}!${lnw(m[1])}`:null}
    if(m=w.match(/^an opponent controls no (.+)$/)){const k=F(f(m[1]));return k?'foeNo!'+k:null}
    if(/^an opponent has no cards in hand$/.test(w))return'oh0';
    if(m=w.match(/^an opponent (cast|has cast|has drawn|drew) (two|three|four) or more (spells|cards) this turn$/))return(/cast/.test(m[1])?'ocast!':'odrew!')+lnw(m[2]);
    if(m=w.match(/^you've sacrificed an? ([a-z]+) this turn$/)){const k=lcount('the number of '+m[1]+'s you sacrificed this turn');return k?`num!${k}!1`:null}
    if(/^a creature is attacking you$/.test(w))return'num!foesOnMe!1';if(/^it's night$/.test(w))return'night';
    if(m=w.match(/^creatures you control have total toughness (\d+) or greater$/))return'ttou!'+m[1];
    if(m=w.match(/^your life total is (\d+) or less$/))return'^lfe!'+(+m[1]+1);
    if(/^a player's life total is less than or equal to half their starting life total$/.test(w))return'anylife!20';
    if(/^there are no (.+?) cards in your hand$/.test(w)&&(m=w.match(/no (.+? card)s/))){const k=F(m[1]);return k?`^num!hnd.${k}!1`:null}
    if(m=w.match(/^there is an? (.+? card) in your graveyard$/)){const k=F(m[1]);return k?`gyc!${k}!1`:null}
    if(/^you've cast (?:an|another) instant or sorcery spell this turn$/.test(w))return'isc!1';
    if(m=w.match(/^you've gained (\d+) or more life this turn$/))return'gl!'+m[1];if(m=w.match(/^you've drawn (two|three) or more cards this turn$/))return'dw!'+lnw(m[1]);
    if(/^(?:~|it) is equipped$/.test(w))return'eqp';if(/^(?:it's|it is) the first combat phase of (?:the|your) turn$/.test(w))return'firstCombat';
  }
  {const c=w.match(/^(no )?((?:\{[wubrgc]\})+) was spent to cast (?:it|~|this spell)$/),l=w.match(/^at least (two|three|four) (white|blue|black|red|green|colorless) mana was spent to cast (?:it|~|this spell)$/);
    if(c){const k=c[2].match(/[a-z]/g);if(new Set(k).size===1)return`${c[1]?'^':''}spent!${k[0].toUpperCase()}${k.length>1?'!'+k.length:''}`;return null}
    if(l)return`spent!${{white:'W',blue:'U',black:'B',red:'R',green:'G',colorless:'C'}[l[2]]}!${{two:2,three:3,four:4}[l[1]]}`;
    const n=w.match(/^you control exactly (one|two|three) (creatures?|artifacts?|lands?)$/);if(n){const k={one:1,two:2,three:3}[n[1]],t=n[2][0].toUpperCase()+n[2].slice(1).replace(/s$/,'');return`ctl!${t}!${k}&^ctl!${t}!${k+1}`}}
 let m,q;if(/^you cast it$/.test(w))return'cst';if(/^you cast (?:it|~|this spell) during your main phase$/.test(w))return'mp';if(/^you cast it from your hand$/.test(w))return'fh';if(/^you didn't cast it from your hand$/.test(w))return'^fh';if(/^an opponent controls more lands than you$/.test(w))return'lt';if(/^you(?:'ve| have) discarded (?:a|one or more) cards? this turn$/.test(w))return'evn!discardedTurn!1';if(m=w.match(/^you have exactly (one|two|three|four|five|six|seven|eight|\d+) cards? in (?:your )?hand$/)){const n=ln(m[1]);if(n!=null)return`hmo!${n}&hle!${n}`}if(/^(?:a permanent you controlled left the battlefield|a permanent left the battlefield under your control) this turn$/.test(w))return'rvt';if(/^a nonland permanent left the battlefield this turn or a spell was warped this turn$/.test(w))return'nlw';if(/^a card left your graveyard this turn$/.test(w))return'lgy';if(/^a creature card was put into your graveyard from anywhere this turn$/.test(w))return'cgy';if(/^you didn't attack with a creature this turn$/.test(w))return'^rd';if(/^you control three or more creatures with different powers$/.test(w))return'cov';if(/^you have more cards in hand than each opponent$/.test(w))return'hmx';if(/^(?:~|it) entered (?:the battlefield )?this turn$/.test(w))return'set';
  if(m=w.match(/^(a|an|another|one|two|three|four|five|\d+)(?: or more)? (.+?) entered the battlefield under your control this turn$/)||(m=w.match(/^you had (a|an|another) (.+?) enter the battlefield under your control this turn$/))){q=lnp(m[2].replace(/s$/,''));if(q&&q.who==='A'&&!/[!:;]/.test(q.flt)){const n=/^(a|an|another)$/.test(m[1])?1:lnw(m[1]);if(n)return`etc!${n}!${q.flt||'Permanent'}${m[1]==='another'?'!o':''}`}}
  if(m=w.match(/^you control (two|three|four|five|six|seven|eight|nine|ten|twenty|\d+) or more other lands$/))return'ctl!Land!'+lnw(m[1])+'!o';if(/^no spells were cast last turn$/.test(w))return'nsl';if(/^you created a token this turn$/.test(w))return'etc!1!token';if(/^creatures you control have total power (\d+) or greater$/.test(w))return'tpw!'+w.match(/\d+/)[0];if(/^a player cast two or more spells last turn$/.test(w))return'tsl';if(/^it's your turn$/.test(w))return'my';if(/^(?:it's|~ is) attacking$/.test(w))return'iatk';if(/^it's not your turn$/.test(w))return'^my';if(/^a creature died this turn$/.test(w))return'die';if(/^(?:~|it) is enchanted or equipped$/.test(w))return'enq';if(/^(?:a|one or more) creatures? died under your control this turn$/.test(w))return'dieY';if(/^you attacked (?:with a creature )?this turn$/.test(w))return'rd';if(/^an opponent lost life this turn$/.test(w))return'oll';if(m=w.match(/^you have (\d+) or more life$/))return'lfe!'+m[1];if(/^(?:there are )?seven or more cards (?:are )?in your graveyard$/.test(w))return'gy7';if(/^there are four or more card types among cards in your graveyard$/.test(w))return'del';if(m=w.match(/^there are (\w+) or more mana values among cards in your graveyard$/)){const n=ln(m[1]);if(/^\d+$/.test(n))return'gmv!'+n}if(m=w.match(/^an opponent has (\w+) or more cards in their graveyard$/)){const n=ln(m[1]);return/^\d+$/.test(n)?'ogy!'+n:null}if(m=w.match(/^you have (\d+) or less life$/))return'^lfe!'+(+m[1]+1);
  if(/^you(?:'ve| have) committed a crime this turn$/.test(w))return'crime';if(/^you've cast another spell this turn$/.test(w))return'csp';if(/^you attacked with creatures with total power (\d+) or greater this combat$/.test(w))return'pkt!'+w.match(/(\d+)/)[1];  if(/^you gained life this turn$/.test(w))return'gl';if(m=w.match(/^defending player controls (a|an|two|three|four|five)(?: or more)? (.+)$/)){q=lnp(m[2].replace(/s$/,''));if(q&&q.who==='A'&&!/[!:;&]/.test(q.flt))return`dfc!${q.flt||'Permanent'}${lnw(m[1])>1?'!'+lnw(m[1]):''}`}if(/^you (?:didn't|haven't|have not|did not) cast (?:a|any) spells? this turn$/.test(w))return'sp0';if(/^you gained or lost life this turn$/.test(w))return'gol';if(/^you gained and lost life this turn$/.test(w))return'gl&^nl';if(/^you descended this turn$/.test(w))return'dsc';if(/^you (?:didn't|haven't) play(?:ed)? a land this turn$/.test(w))return'lp0';if(m=w.match(/^you control (a|an|two|three|four|five|\d+)(?: or more)? tapped creatures?$/))return'ctl!Creature.tapped!'+lnw(m[1]);if(m=w.match(/^you gained (\d+) or more life this turn$/))return'gl!'+m[1];if(m=w.match(/^you(?:'ve)? drew (two|three|\d+) or more cards this turn$/))return'dw!'+ln(m[1]);if(m=w.match(/^you've cast (a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fifteen|twenty|thirty|forty|fifty|\d+) or more noncreature spells this turn$/)||(m=w.match(/^you've cast (a) noncreature spell this turn$/)))return'spn!'+lnw(m[1]);if(m=w.match(/^you have (a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fifteen|twenty|thirty|forty|fifty|\d+) or more cards in hand$/))return'hmo!'+lnw(m[1]);if(/^(?:~|it) is equipped$/.test(w))return'eqp';if(/^(?:~|it) is enchanted$/.test(w))return'ench';if(/^(?:~|it) isn't attacking or blocking$/.test(w))return'^iab';if(m=w.match(/^(white|blue|black|red|green) is the most common color among all permanents or is tied for most common$/))return'mcc!'+'WUBRG'['white blue black red green'.split(' ').indexOf(m[1])];if(m=w.match(/^(?:~|it) has (a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fifteen|twenty|thirty|forty|fifty|\d+) or more ([a-z]+) counters on it$/))return'cn!'+m[2]+'!'+lnw(m[1]);if(/^(?:~|it) is monstrous$/.test(w))return'mns';if(/^(?:~|it) is your commander$/.test(w))return'icm';if(/^you control your commander$/.test(w))return'cmd';if(m=w.match(/^an opponent has (a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fifteen|twenty|thirty|forty|fifty|\d+) or more poison counters$/))return'opz!'+lnw(m[1]);if(m=w.match(/^creatures you control have total power (\d+) or greater$/))return'tpw!'+m[1];if(/^you have the city's blessing$/.test(w))return'cbl';if(/^(?:it|~) attacked this turn$/.test(w))return'atd';if(/^an opponent has no cards in hand$/.test(w))return'oh0';if(m=w.match(/^an opponent has (\d+) or less life$/))return'olf!'+m[1];if(/^there are no cards in your graveyard$/.test(w))return'ngy';if(m=w.match(/^there's an? ([a-z]+) card in your graveyard$/)){q=lnp(m[1]+' card');return q&&!/[!:;]/.test(q.flt)?'gyc!'+q.flt+'!1':null}if(m=w.match(/^you've cast (a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fifteen|twenty|thirty|forty|fifty|\d+) or more spells this turn$/))return'spc!'+lnw(m[1]);if(/^(?:it's|~ is) enchanted$/.test(w))return'ench';if(/^a player has no cards in hand$/.test(w))return'ah0';if(m=w.match(/^(?:there is )?an? (artifact|enchantment|planeswalker|legendary creature)( is)? on the battlefield$/))return'bfa!'+m[1][0].toUpperCase()+m[1].slice(1).replace(/legendary creature/i,'Creature.Legendary');if(/^you have no cards in hand$/.test(w))return'h0';if(m=w.match(/^there are (two|three|four|five|six|seven|eight|nine|ten|\d+) or more (.*?)cards in your graveyard$/)){const n=ln(m[1]);if(!/^\d+$/.test(n))return null;if(!m[2].trim())return'gyn!'+n;if(/^permanent $/.test(m[2]))return'gyc!perm!'+n;q=lnp(m[2].trim().replace(/ and\/or /,' or ')+' card');return q&&!/[!:;&]/.test(q.flt)?`gyc!${q.flt.replace(/\.?Card$/,'').replace(/^Card\.?/,'')}!${n}`:null}if(m=w.match(/^you have (one|two|three|four|\d+) or fewer cards in hand$/))return'hle!'+ln(m[1]);if(/^(?:it's|~ is) untapped$/.test(w))return'ut';if(/^(?:it's|~ is) tapped$/.test(w))return'^ut';if(/^(?:it's|~ is) attacking alone$/.test(w))return'iatk&al';if(m=w.match(/^you've drawn (two|three|\d+) or more cards this turn$/))return'dw!'+ln(m[1]);if(m=w.match(/^an opponent controls (?:a|an) (.+)$/)){q=lnp(m[1]);return q&&q.who==='A'&&!/[!:;&]/.test(q.flt)?'octl!'+q.flt:null}if(m=w.match(/^(?:it|~) has (?:a|an) (.+?) counter on it$/)){const k=lck(m[1]);return!k||k==='loy'?null:k==='p1'?'c1!1':'cn!'+k+'!1'}if(/^you're the monarch$/.test(w))return'mon';
  if(m=w.match(/^you (?:don't|do not) control (an?) (.+)$/))w='you control no '+m[2];if(m=w.match(/^you control (another|no) (.+)$/)){q=lnp(m[2]);if(!q||q.who!=='A'||/[!:;]/.test(q.flt))return null;const f=q.flt||'Permanent';return m[1]==='no'?`^ctl!${f}!1`:`ctl!${f}!1!o`}
  if(m=w.match(/^you control (a|an|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|ten|\d+)(?: or more)? (.+)$/)){if(/^another|other /.test(m[2]))return null;const n=ln(m[1]);q=lnp(m[2]);return n&&/^\d+$/.test(n)&&q&&q.who==='A'&&!/[!:;]/.test(q.flt)?`ctl!${q.flt||'Permanent'}!${n}`:null}
  return null}
// a static ability under a condition: "As long as C, X" or "X as long as C"; X must be a static ability whose effects check a condition (N, B, A)
// "a Human or an Angel", "legendary", "blue", "an artifact" → filter for the enchanted or equipped creature
function lhst(w){w=w.toLowerCase().replace(/ creature$/,'');const C={white:'White',blue:'Blue',black:'Black',red:'Red',green:'Green'};if(C[w])return C[w];if(w==='legendary')return'Legendary';const L=w.split(/ or /).map(x=>x.replace(/^an? /,''));if(L.every(x=>/^[a-z]+$/.test(x)&&(CTY.has?CTY.has(x[0].toUpperCase()+x.slice(1)):CTY.includes(x[0].toUpperCase()+x.slice(1)))))return L.map(x=>x[0].toUpperCase()+x.slice(1)).join('/');if(L.every(x=>/^(artifact|enchantment)$/.test(x)))return L.map(x=>x[0].toUpperCase()+x.slice(1)).join('/');return null}
// ---------- abilities granted by an Aura or Equipment ----------
// "Enchanted creature gets +2/+2 and has flying and "{T}: …"": the bonus is read as usual. An activated ability belongs to
// the creature or land (N:ga,X), a triggered one is read as a trigger of the attachment about its creature (xk, xh, xd …).
const LGA='the attachment';
function lgrant(s,d){
  const m=s.match(/^(Enchanted|Equipped) (creature|land|permanent|artifact|planeswalker) ([^"]*"[^"]+".*)$/);if(!m||m[1]==='Enchanted'&&!/Aura/.test(d?.t||'')||m[1]==='Equipped'&&!/Equipment/.test(d?.t||''))return null;
  const host=m[1].toLowerCase()+' '+m[2],Q=[];let rest=m[3].replace(/"([^"]+)"/g,(_,x)=>{Q.push(x);return'§'});
  /* what remains must be a plain bonus and keywords */rest=rest.replace(/,? and §/g,', §').replace(/§\./g,'§');const h=rest.match(/^(?:gets ([+−-]\d+\/[+−-]\d+)(?:,)?(?: and| ,|,)? ?)?(?:has )?((?:[a-z ]+, (?:and )?)*(?:[a-z ]+)?)(?:, )?§(?:, §)*$/);if(!h)return null;
  const kws=h[2].replace(/ and /g,', ').split(',').map(x=>x.trim()).filter(Boolean);if(kws.some(k=>k==='and'||!LK[k]))return null;
  const fx=[],base=(h[1]?'gets '+h[1]:'')+(h[1]&&kws.length?' and ':'')+(kws.length?'has '+(kws.length>1?kws.slice(0,-1).join(', ')+' and '+kws.at(-1):kws[0]):'');
  if(base){const r=lstat0(`${m[1]} ${m[2]} ${base}`,d);if(!r?.fx||r.kw)return null;fx.push(...r.fx)}
  for(const q0 of Q){const q=q0.replace(/\.$/,'')+'.';if(q.includes(LGA))return null;
    if(m[2]==='land'){const r=lstat0(`Enchanted land has "${q}"`,d);if(r?.fx){fx.push(...r.fx);continue}}
    if(m[2]==='planeswalker'){ // a loyalty ability (request 303)
      const r=/^\[?[+−-]/.test(q)&&learn({n:'Granted Ability',t:'Legendary Planeswalker',cost:'',o:q});
      if(!r||[].concat(r.un||[]).length||r.kw||r.mana||!r.fx.length||r.fx.some(f=>!/^L[^|]*$|^L[^:]*:/.test(f)||/[@;^]/.test(f)))return null;
      fx.push(...r.fx.map(f=>'N:ga,X,'+f.replace(/,/g,'@')));continue}
    if(!/^(When|Whenever|At) /.test(q)){ // activated: the source is the creature or land
      const r=learn({n:'Granted Ability',t:m[2]==='land'?'Land':'Creature',cost:'',pt:'1/1',o:q});
      if([].concat(r.un||[]).length||r.kw||r.mana||!r.fx.length||r.fx.some(f=>!/^a/.test(f)||/[@;^]|\bqc|\|[^:]*x/.test(f)))return null;
      let K=r.fx.map(f=>'N:ga,X,'+f.replace(/,/g,'@'));const key=f=>f.split(':')[1];/* a second ability with the same cost stays an ability of its own */while(fx.some(f=>/^N:ga,X,/.test(f)&&K.some(k=>key(k)===key(f))))K=K.map(f=>f.replace(/^(N:ga,X,[^|]*\|[^&?:]*)/,'$1#'));fx.push(...K);continue}
    /* triggered: the engine starts it from the attachment. Nobody should lose out by who controls the creature, so only on attachments for your own creatures */
    if(m[2]==='land'||/\b(?:each|other|another|unless|target opponent gains)\b/.test(q)&&!/each upkeep/.test(q)||/(?:~|\bit) deals|lose|sacrifice|cumulative|-1\/-1|you may/i.test(q))return null;
    const o=q.replace(/~/g,host),r=learn({n:'Granted Trigger',t:d.t,cost:'',o});
    if([].concat(r.un||[]).length||r.kw||r.mana||!r.fx.length||r.fx.some(f=>/:!*\?/.test(f)||/^[SN]/.test(f)&&f!=='N:K,+'))return null;const G=[];for(let f of r.fx){if(f==='N:K,+')continue;/* "you" is the creature's controller: its upkeep and end step (xu, xz), and that player gets the effect */
      f=f.replace(/^([uz])(?=[?:])/,'x$1');if(!/^x[a-z]+[?~]?[^:]*:/.test(f))return null;
      if(/^x[uzkd]/.test(f)){const q=f.match(/^(x[uzkd][^:]*):(O,[^,]*,.+,Y|[DLQI],[^,]*,Y|H,[^,]*(?:,Y)?)$/);if(!q){if(/^x[kd]/.test(f)&&m[1]==='Equipped'){G.push(f);continue}return null}f=q[1]+':'+(/^H,[^,]*$/.test(q[2])?q[2]+',X':q[2].replace(/,Y$/,',X'))}
      G.push(f)}fx.push(...G)}
  return{fx}}
// ---------- what an Aura or Equipment turns its permanent into (request 281) ----------
// "gets +2/+2, has flying, and is a white Angel in addition to its other colors and types", "is a 3/3 black Ooze creature",
// "has base power and toughness 1/1", "As long as enchanted permanent is a creature, it …": N:bea,P/Q,TYPES,COLORS,HOW,FILTER.
// The other parts of the sentence are read as usual.
function lwear(l,d){
  let s=l.trim().replace(/\.$/,'').replace(/\. (?:It's|They're) still (?:a )?lands?$/,'').replace(/ that's still a land$/,'').replace(/"([^"]*),"/g,'"$1."'),m,flt='';
  if(m=s.match(/^As long as (enchanted|equipped) permanent is an? (creature|Vehicle|Equipment|land|planeswalker), it(?: (.+)|'s (.+))$/)){
    if(m[2]==='creature'&&/^(?:gets?|has|is|loses|can't)\b/.test(m[3]||'')||m[2]==='Vehicle'&&m[4]){flt=cap1(m[2]);s=`${cap1(m[1])} creature ${m[3]||'is '+m[4]}`}else return null}
  if(!(m=s.match(/^(Enchanted|Equipped) (creature|land|permanent|artifact|Plains|Island|Swamp|Mountain|Forest) (.+)$/)))return null;
  if(m[1]==='Enchanted'?!/Aura/.test(d?.t||''):!/Equipment/.test(d?.t||''))return null;
  const Q=[],host=m[1],land=/^(?:land|[A-Z])/.test(m[2]),rest=[];
  const parts=m[3].replace(/"[^"]*"/g,x=>'§'+(Q.push(x)-1)+'§').split(/,? and (?=(?:is|has|gets|loses|can't|doesn't) )|, (?=(?:is|has|gets|loses|can't) )/);
  if(parts.some(x=>/^loses all\b/.test(x)))return null;
  let size='',types=null,col='',kw='';
  for(const x of parts){
    if(m=x.match(/^has base power and toughness (\d+\/\d+)$/)){size=m[1];continue}
    if(!/^is /.test(x)||/^is goaded$/.test(x)){rest.push(x);continue}
    m=x.match(/^is (?:an? )?(?:(\d+\/\d+) )?((?:(?:white|blue|black|red|green|colorless)(?:,? and |, | )?)*)((?:[A-Z][a-z'-]+ ?|artifact ?|enchantment ?|creature ?)*?)(?: ?with base power and toughness (\d+\/\d+)| ?with ([a-z ,]+?))?(?: ?in addition to its other ((?:creature |card )?types|colors and types|colors and creature types|colors))?$/);
    if(!m||types!=null||!m[2]&&!m[3].trim())return null;
    const W=m[3].trim().split(' ').filter(Boolean).map(w=>/^[a-z]/.test(w)?cap1(w):w),T=W.filter(w=>w!=='Creature'),cr=W.includes('Creature');
    if(T.some(w=>!/^(?:Artifact|Enchantment)$/.test(w)&&!CTY.has(w)))return null;
    if(m[1]||m[4])size=m[1]||m[4];
    const add=!!m[6],C=(m[2].match(/white|blue|black|red|green|colorless/g)||[]).map(c=>LCL[c]).join('');
    if(add&&!C&&!T.length&&!cr)return null;
    if(m[6]==='colors'&&W.length)return null;
    if(!add&&!(land&&cr)&&(W.some(w=>/^(?:Artifact|Enchantment)$/.test(w))||cr||/permanent|artifact/.test(s.split(' ')[1])||!T.length))return null;
    types=[...(cr?['Creature']:[]),...T].join(' ');
    if(!add&&!land&&T.length)types='='+types;
    col=(C&&/colors/.test(m[6]||'')?'+':'')+C;
    if(m[5]){const k=lkw(m[5]);if(k==null)return null;kw=k}
  }
  if(!size&&types==null&&!flt)return null;
  const fx=[];
  if(rest.length||kw){
    let base=null;
    for(const x of[...rest.map(x=>x.replace(/§(\d+)§/g,(_,k)=>Q[k])),...(kw?[null]:[])]){
      const r=x==null?{fx:[`N:A,0,0,${kw},`]}:lstat(`${host} creature ${x}`,d);
      if(!r?.fx?.length||r.kw)return null;
      for(const f of r.fx){
        const a=f.split(',');
        if(a[0]==='N:A'&&base!=null&&a[1]==='0'&&a[2]==='0'){const b=fx[base].split(',');b[3]=(b[3]||'')+(a[3]||'');b[4]=(b[4]||'')+(a[4]||'');fx[base]=b.join(',');continue}
        if(a[0]==='N:A'&&base==null)base=fx.length;
        fx.push(f);
      }
    }
  }
  if(size||types!=null)fx.push(`N:bea,${size},${types||''},${col},,${flt}`.replace(/,+$/,''));
  return fx.length?{fx}:null;
}
const LCL={white:'W',blue:'U',black:'B',red:'R',green:'G',colorless:'C'};
function lstat(l,d){{const w=lwear(l,d);if(w)return w}if(/^If enchanted land would be destroyed, instead sacrifice ~ and that land gains indestructible until end of turn\.?$/.test(l.trim()))return{fx:['N:umb,s']};if(/^Players can't cast spells during combat\.?$/i.test(l.trim()))return{fx:['N?icb:nc,,A']};if(/gtspec/.test(l))return lgrantS(l.trim().replace(/\.$/,''),d);const r=lstat0(l,d)||lgrant(l.trim(),d);if(r)return r;{const p=lpvS(l);if(p)return{fx:p}}let s=l.replace(/\.$/,'');
  {const u=s.match(/^~ can't be blocked except by (.+)$/);if(u){const N=[];for(const w0 of u[1].split(/,? and\/or |,? or |, /)){const w=LK[w0]?'creature with '+w0:w0,q=lnp(w.replace(/^(?:creatures|a creature) (with)/,'creature $1'));if(!q||q.who!=='A'||q.flt.includes('/'))return null;const T=q.flt.split('.').filter(x=>x!=='Creature');if(T.length!==1)return null;const t=T[0];N.push(t==='fly'?'nofly':/^kw.$/.test(t)?'n'+t:/^[A-Z][a-z]+$/.test(t)?'non'+t:null)}return N.every(Boolean)?{fx:['N:ub,'+N.join('.')]}:null}}
  {const u=s.match(/^~ can't be blocked unless (.+)$/);if(u){const c=lasl(u[1]);return c&&!c.includes('&')?{fx:[`N?^${c}:B,0,0,0`]}:null}s=s.replace(/^(~ can't be blocked) if (.+)$/,'$1 as long as $2')}
  {const m=s.match(/^Prevent all (combat )?damage that would be dealt (to and dealt )?by (?:enchanted|equipped) creature$/);if(m)return{fx:['N:pdx,'+(m[1]?'c':'')+(m[2]?',b':'')]}}
  {const m=s.match(/^If damage would be dealt to ~( while it has a \+1\/\+1 counter on it)?, prevent that damage(?:\. Remove a \+1\/\+1 counter from ~|( and remove a \+1\/\+1 counter from (?:it|~))|( and remove that many \+1\/\+1 counters from (?:it|~))|( and put that many \+1\/\+1 counters on (?:it|him|her|~))|(\. Put a -1\/-1 counter on ~ for each 1 damage prevented this way))$/);
   if(m)return{fx:['N:phd,'+(m[3]?'n':m[4]?'g':m[5]?'m':'1')+(m[1]?',c':'')]}}
  {const h=s.match(/^As long as (enchanted|equipped) creature is (.+?), it ((?:gets|has) .+)$/i)||s.match(/^(Enchanted|Equipped) creature ((?:gets|has) .+?) as long as it's (.+)$/i);if(h){const[who,ty,X]=/^As long/i.test(s)?[h[1],h[2],h[3]]:[h[1],h[3],h[2]];const F=lhst(ty);if(!F)return null;const t=lstat0(who[0].toUpperCase()+who.slice(1).toLowerCase()+' creature '+X,d);return t&&!t.kw&&t.fx?.length&&t.fx.every(f=>/^N:A,/.test(f))?{fx:t.fx.map(f=>'N?hst!'+F+':'+f.slice(2))}:null}}let m=s.match(/^(?:(?:Threshold|Metalcraft|Delirium|Hellbent|Ferocious|Coven|Corrupted|Formidable|Lieutenant|Max speed) — )?As long as ([^,]+), (.+)$/)||s.match(/^(?:(?:Threshold|Metalcraft|Delirium|Hellbent|Ferocious|Coven|Corrupted|Formidable|Lieutenant|Max speed) — )?(.+?) as long as (.+)$/);if(!m||/for as long as/i.test(s))return null;
  const[C,X0]=/^As long as|— As long as/.test(s)?[m[1],m[2]]:[m[2],m[1]],X=X0.replace(/^(creatures you control|~) also /i,'$1 ');if(/\bas long as\b/i.test(X))return null;const c=lasl(C);if(!c||c.includes('&'))return null;
  const parts=X.match(/^(~ gets [+−-]\d+\/[+−-]\d+) and (creatures you control (?:have|get) .+)$/i)?X.match(/^(~ gets [+−-]\d+\/[+−-]\d+) and (creatures you control (?:have|get) .+)$/i).slice(1):[X];
  const fx=[],sg2=v=>v.replace('−','-').replace('+','');for(const x of parts){
    /* "~ has "<triggered or activated ability>"" under the condition: the ability's trigger or cost carries the condition */{const qh=x.match(/^~ (?:gets ([+−-]\d+)\/([+−-]\d+),? and )?has "([^"]+)"$/);if(qh){const r=learn({n:d?.n||'Granted Ability',t:d?.t||'Creature',cost:'',pt:'1/1',o:qh[3]});if([].concat(r.un||[]).length||r.kw||!r.fx.length)return null;for(const y of r.fx){const i=y.indexOf(':');let k=y.slice(0,i);if(/^N|\?/.test(k)||!/^[a-zA-Z]/.test(k))return null;const j=k.indexOf('~');k=/^[aqL]/.test(k)||j<0?k+'?'+c:k.slice(0,j)+'?'+c+k.slice(j);fx.push(k+y.slice(i))}if(qh[1])fx.push(`N?${c}:B,${sg2(qh[1])},${sg2(qh[2])},`);continue}}
    const g=x.match(/^~ gets ([+−-]\d+)\/([+−-]\d+)(?:,? and (.+))?$/),sg=v=>v.replace('−','-').replace('+','');if(g){let k='';if(g[3]){const t=lstat0('~ '+g[3].replace(/^has /,'has '),d);if(!t||!t.kw||t.fx?.length)return null;k=t.kw}fx.push(`N?${c}:B,${sg(g[1])},${sg(g[2])},${k}`);continue}
    if(/^~ /.test(x)){const t=lstat0(x,d);if(t&&t.kw&&!t.fx?.length){fx.push(`N?${c}:B,0,0,${t.kw}`);continue}}const t=lstat0(x.replace(/^creatures you control/i,'Creatures you control'),d);if(!t||t.kw||!t.fx?.length||!t.fx.every(f=>/^N:(N|B|A|sd|dwr|c),/.test(f)))return null;fx.push(...t.fx.map(f=>'N?'+c+':'+f.slice(2)))}return{fx}}
/* requests 226 to 232: rules for drawing, mana, casting, entering, attacking and damage */
function lrule24(s,d){let m,q;const W={'an opponent':'O','you':'Y','a player':'A'},one=x=>({fx:[x]});
  if(m=s.match(/^If (an opponent|you|a player) would draw (a card|two or more cards)(?: (except the first one (?:you|they) draw in each of (?:your|their) draw steps)| while (you have .+?|your .+?))?, (?:instead (.+)|(.+) instead)$/i)){
    const who=W[m[1].toLowerCase()],t=(m[5]||m[6]).replace(/^that player skips that draw and (?=you draw)/,''),c=m[4]?lasl(m[4]):'';if(m[4]&&(!c||/[,&:]/.test(c)||who!=='Y'))return null;
    const n=t.match(/^(?:you |they |that player )?draws? (two|three) cards$/i);
    let w=n&&(who==='Y')===!/^(?:they|that player)/i.test(t)?ln(n[1]):/^you draw a card$/i.test(t)&&who==='O'?'you':/^you and that player each draw a card$/i.test(t)?'each':/^(?:that player skips|skip) that draw$/i.test(t)?'0':null;
    if(w==null){if(/\bdraws?\b|\btarget\b|\bmay\b|\bthat\b|\bthey\b|\bthis way\b/i.test(t))return null;const e=leff(t[0].toUpperCase()+t.slice(1)+'.');if(!e.ok||e.pay||e.cnd||e.fx.length!==1||!/^(?:O,\d+,(?:\d+|\{[^,@]*),Y|win|P,\d+,S)$/.test(e.fx[0]))return null;w=e.fx[0].replace(/,/g,'@')}
    return one(`N${c?'?'+c:''}:dwr,${who},${m[2]==='a card'?m[3]?'nfd':'':'two'},${w}`)}
  if(m=s.match(/^Each (opponent|player) can't draw more than (one|two) cards? each turn$/i))return one(`N:mxd,${/^o/i.test(m[1])?'O':'A'},${ln(m[2])}`);
  if(m=s.match(/^If you tap a (permanent|basic land) for mana, it produces (twice|three times) as much of that mana instead$/i))return one('N:mmul,'+(m[2]==='twice'?2:3)+(/^b/i.test(m[1])?',Basic.Land':''));
  // request 317: extra mana, other mana (N:g with WHO, N:mrp)
  if(m=s.match(/^Whenever (you tap|a player taps) (?:an? )?(.+?) for (mana|\{C\})(?: while (you're the monarch))?, (?:that player adds|add) (?:(one mana of any type that .+ produced)|an additional ((?:\{[WUBRGC]\})+|one mana of any color))$/i)||(s.match(/^Whenever an? (.+?) is tapped for mana, its controller adds (one mana of any type that land produced|an additional ((?:\{[WUBRGC]\})+))$/i))){
    const all=!/^you/i.test(m[1]),z=/is tapped for/.test(s),W=z?m[1]:m[2],same=z?!m[3]:!!m[5],col=z?m[3]:m[6],imp=/^land with the same name as the exiled card$/i.test(W);
    let F=imp?'imprint':null;
    if(!imp){const L=W.match(/^([A-Z]\w+), ([A-Z]\w+), or ([A-Z]\w+)$/);if(L)F=L.slice(1).join('/');else{q=lnp(W);if(!q||q.who!=='A'||q.other||/[!:;?~&,]/.test(q.flt))return null;F=q.flt==='Land'||/^permanent$/i.test(W)&&!q.flt?'':q.flt}}
    if(/^permanent$/i.test(W))F='perm';
    const K=same?'*':/^one/.test(col)?'WUBRG':col.match(/[WUBRGC]/)[0],n=same||/^one/.test(col)?1:col.length/3;
    if(col&&!/^one/.test(col)&&new Set(col.match(/[WUBRGC]/g)).size>1)return null;
    const c1=!z&&m[3]==='{C}';if(c1&&(K!=='C'||n>1))return null;
    return{fx:Array(n).fill(`N${!z&&m[4]?'?mon':''}:g,${F},${K}${all?',A':c1?',':''}${c1?',C':''}`)}}
  if(m=s.match(/^If an? (.+?) is tapped for mana, it produces (?:(colorless mana|\{[WUBRGC]\})|mana of a color of your choice) instead of any other type( and amount)?$/i)){
    const mine=/ you control$/i.test(m[1]);q=lnp(m[1].replace(/ you control$/i,''));if(!q||q.who!=='A'||q.other||/[!:;?~&,]/.test(q.flt))return null;
    return one(`N:mrp,${q.flt||'Land'},${m[2]?/colorless/i.test(m[2])?'C':m[2][1]:'WUBRG'}${mine?',Y':m[3]?',':''}${m[3]?',1':''}`)}
  if(m=s.match(/^If tapped for mana, (.+?) instead of any other type$/i)){
    const L=m[1].split(/, (?:and )?/).map(x=>x.match(/^(Plains|Islands|Swamps|Mountains|Forests) produce \{([WUBRG])\}$/));
    return L.every(Boolean)?{fx:L.map(x=>`N:mrp,${x[1]==='Plains'?x[1]:x[1].slice(0,-1)},${x[2]}`)}:null}
  if(m=s.match(/^Whenever enchanted land is tapped for mana, its controller adds an additional (?:((?:\{[WUBRG]\})+)|(one|two) mana (?:of any color|in any combination of colors)|\{([WUBRG])\} for each (.+))$/i)){
    if(m[4]){k=lcount(m[4]);return k?one(`N:xm,${m[3]},${k}`):null}
    if(m[1]){const C=[...new Set(m[1].match(/[WUBRG]/g))];return C.length===1?one(`N:xm,${C[0]}${m[1].length>3?','+m[1].length/3:''}`):null}
    return one('N:xm,WUBRG'+(m[2].toLowerCase()==='two'?',2':''))}
  if(m=s.match(/^Whenever you tap an? (land|nonland permanent|creature|Plains|Island|Swamp|Mountain|Forest) for mana, add (?:(one mana of any type that (?:land|permanent) produced)|(?:an additional )?\{([WUBRGC])\})$/i))return one(`N:g,${{land:'','nonland permanent':'nonLand',creature:'Creature'}[m[1].toLowerCase()]??m[1]},${m[2]?'*':m[3]}`);
  if(/^Your opponents can't cast spells from anywhere other than their hands$/i.test(s))return one('N:ncz,O,nh');
  // request 266: when spells may be cast at all
  if(/^Creature cards you own that aren't on the battlefield have flash$/.test(s))return one('N:fls,Creature');
  if(/^Each opponent can cast spells only any time they could cast a sorcery$/.test(s))return one('N:cst,s,O');
  {const m=s.match(/^Equip (?:abilities you activate( of other Equipment)?|costs you pay) cost \{(\d)\} less(?: to activate)?$/);if(m)return one(`N:eqd,${m[2]}${m[1]?',oth':''}`)}
  if(/^Your opponents can't cast spells during combat$/.test(s))return one('N:cst,c,O');
  if(/^(?:Players can cast spells only during their own turns|You can cast spells only during your turn)$/.test(s))return one('N:cst,m,'+(s[0]==='P'?'A':'Y'));
  if(m=s.match(/^Players can't cast spells from (graveyards|libraries|exile)(?: or (graveyards|libraries|exile))?$/i))return one('N:ncz,A,'+m.slice(1).filter(Boolean).map(x=>({graveyards:'gy',libraries:'lib',exile:'ex'})[x]).join('/'));
  if(m=s.match(/^(Creature|Permanent|Nonland permanent) cards in graveyards( and libraries)? can't enter the battlefield$/i))return one(`N:enb,gy${m[2]?'/lib':''},${{c:'Creature',p:'',n:'nonLand'}[m[1][0].toLowerCase()]}`);
  if(/^If a nontoken creature would enter (?:the battlefield )?and it wasn't cast, exile it instead$/i.test(s))return one('N:enb,,Creature,ex');
  if(/^Each opponent can't cast noncreature spells with mana value greater than the number of lands that player controls$/i.test(s))return one('N:ncv,O,nonCreature');
  if(/^Your opponents can't cast spells during your turn$/i.test(s))return one('N:ycs');
  if(m=s.match(/^You can't cast (noncreature|creature) spells$/i))return one(`N:nc,${/^n/i.test(m[1])?'nonCreature':'Creature'},Y`);
  // requests 231 to 234: searching, blocking, becoming a target, other costs for whole groups of spells
  if(m=s.match(/^(Players|Your opponents) can't search libraries$/i))return one(`N:sno,${/^p/i.test(m[1])?'A':'O'}`);
  if(m=s.match(/^If an opponent would search a library, that player searches the top (\w+) cards of that library instead$/i))return/^\d+$/.test(ln(m[1])||'')?one('N:sft,O,'+ln(m[1])):null;
  if(m=s.match(/^No more than (one|two|three) creatures? can block each combat$/i))return one(`N:blm,${ln(m[1])}`);
  if(/^Creatures you control can't attack$/i.test(s))return one('N:nya');
  if(m=s.match(/^Each spell costs \{(\d+)\} more to cast except during its controller's turn$/i))return one(`N:c,,${m[1]},N`);
  if(m=s.match(/^(Once each turn, )?[Yy]ou may (?:pay (.+?) rather than pay the mana cost for|cast) ((?:an? )?[^.]*?\bspells?\b|spells)( (?:that )?you cast)?( from your hand| from exile)?( without paying their mana costs)?$/)){
    const pay=m[2],free=m[6];if(!pay===!free)return null;
    let C='|';if(pay&&!/^\{0\}$/.test(pay)){C=/^\{/.test(pay)&&/^(?:\{[0-9WUBRG]\})+$/.test(pay)?lcost(pay)+'|':/^eight \{E\}$/.test(pay)?'|&E!8':null;if(!C)return null}
    const w=m[3].replace(/^an? /,'');let F='';
    if(!/^spells?$/i.test(w)){if(/^permanent spells?$/i.test(w))F='perm';else{q=lnp(w.replace(/ spells?$/i,'').replace(/^(\w+)$/,(x)=>x)+' card');if(!q||q.other||q.who!=='A'||/[!:;,?]/.test(q.flt))return null;F=q.flt.replace(/\.Card$|^Card$|^Card\./,'').replace(/\.Card\b/g,'');if(!F)return null}}
    return one(`N:fcs,${C},${F},${/hand/.test(m[5]||'')?'h':''}${/exile/.test(m[5]||'')?'x':''}${m[1]?'1':''}`.replace(/,+$/,''))}
  if(m=s.match(/^No more than (one|two|three) creatures? can attack( you)? each combat$/i))return one(`N:atm,${ln(m[1])}${m[2]?'':',A'}`);
  if(m=s.match(/^If (a|an|another) (?:(.+?) )?source( you control| an opponent controls)? would deal (combat |noncombat )?damage to (a permanent or player|an opponent or a permanent an opponent controls|an opponent|you), it deals (?:(double|triple) that damage|that much damage plus (\d+))(?: to that (?:permanent or player|player|permanent)| to you)?(?: instead| instead\.)$/i)){
    const to={a:['A',''],o:['O','-'],y:['Y','-']},T=/^a perm/i.test(m[5])?['A','']:/permanent/.test(m[5])?['O','']:/^an opp/i.test(m[5])?['O','-']:['Y','-'];
    let F='';if(m[2]){const q=lnp(m[2]+' card');if(!q||q.other||q.who!=='A'||/[!:;,?]/.test(q.flt))return null;F=q.flt.replace(/\.Card$|^Card$|^Card\./,'').replace(/\.Card\b/g,'');if(!F)return null}
    const o=/another/i.test(m[1]),w=o?'a':/you/.test(m[3]||'')?'Y':m[3]?'O':'A';if(o&&!/you/.test(m[3]||''))return null;
    return one(`N:sd,${m[6]?(/^d/i.test(m[6])?'x2':'x3'):'+'+m[7]},${w},${T[0]},${m[4]?m[4][0]:''},${F},${T[1]}`.replace(/,+$/,''))}
  return null}
function lstat0(l,d){let m,q,k;let s=l.replace(/\.$/,'');/* who can't block whom (request 195) */if(!/^~ can't be blocked (?:except )?by /.test(s)){let h=lnbk(s,true);if(h)return{fx:h.map(x=>'N:'+x)};if(m=s.match(/^((?:Enchanted|Equipped) creature|.+? you control) ((?:gets?|has|have) .+?) and (can't (?:be blocked|block) .+)$/)){h=lnbk(m[1]+' '+m[3],true);const r=h&&lstat0(m[1]+' '+m[2]+'.',d);if(r?.fx&&!r.un?.length)return{...r,fx:[...r.fx,...h.map(x=>'N:'+x)]}}}/* the legend rule (request 192) */if(m=s.match(/^The "legend rule" doesn't apply(?: to (.+ you control))?$/)){if(!m[1])return{fx:['N:nlr,,A']};q=lnp(m[1]);if(!q||q.other||q.who!=='Y'||/[!:;,@#]/.test(q.flt)||!q.flt&&q.ts!=='caepl')return null;return{fx:['N:nlr'+(q.flt&&q.flt!=='Permanent'?','+q.flt:'')]}}/* "~ enters prepared" (request 36): N:prepared; the engine then offers a copy of the spell half once */if(/^~ enters prepared$/i.test(s))return{fx:['N:prepared']};/* requests 24, 26, 37: "You may have ~ assign its combat damage as though it weren't blocked" N:asUnblocked; "~ can't block creatures with power N or greater" N:blockBelow,N; "You may cast ~ as though it had flash if you pay {N} more to cast it" N:flashCost,N */if(/^You may have ~ assign its combat damage as though it weren't blocked$/i.test(s))return{fx:['N:asUnblocked']};if(q=s.match(/^~ can't block creatures with power (\d+) or greater$/i))return{fx:['N:blockBelow,'+q[1]]};if(q=s.match(/^You may cast ~ as though it had flash if you pay \{(\d+)\} more to cast it$/i))return{fx:['N:flashCost,'+q[1]]};
  {const w=lrule24(s,d);if(w)return w}
  // lane: white-blue creatures
  // "You may exile a blue card from your hand rather than pay ~'s mana cost", also with "If CONDITION, "
  if(m=s.match(/^(?:If ([^,]+), )?you may (.+) rather than pay ~'s mana cost$/i)){const c=m[1]?lasl(m[1]):'',k=lpay(m[2]);if(k&&c!=null&&!/\|.*&[^&]*x/.test(k))return{fx:[`N${c?'?'+c:''}:aw,${k}`]}}
  // lane: black-red creatures
  // lane: green, multicolor and colorless creatures
  // lane: white, blue and black spells
  // lane: red, green and multicolor spells
  // lane: other permanents
  if(/^~ enters with a \+1\/\+1 counter on it for each color of mana spent to cast it$/i.test(s))return{fx:['N:e,spentColors']};
  if(/^If you would roll one or more dice, instead roll that many dice plus one and ignore the lowest roll$/i.test(s.replace(/\.$/,'')))return{fx:['N:rlx']};
  if(/^Sunburst$/i.test(s))return{fx:/Creature/.test(d.t)?['N:e,spentColors']:['N:e,spentColors,qc','N:qn,charge']};
  if(/^A deck can have any number of cards named ~$/.test(s))return{fx:[]};
  if(/^As ~ enters, you may pay 3 life\. If you don't, it enters tapped$/.test(s))return{fx:['N:t,$3']};
  if(m=s.match(/^~ can't block creatures with power (\d+) or greater$/))return{fx:['N:blockBelow,'+m[1]]};
  if(/^~ can't block and can't be blocked$/.test(s))return{kw:'j0'};
  /* statics of an Aura or Equipment about blocking: 0 can't be blocked, O by at most one creature, E blocks only flyers, j can't block */
  if(m=s.match(/^(?:Enchanted|Equipped) creature (can't be blocked|can't be blocked by more than one creature|can block only creatures with flying)$/i))return{fx:[`N:A,0,0,${/only/.test(m[1])?'E':/more/.test(m[1])?'O':'0'},`]};
  if(m=s.match(/^((?:Enchanted|Equipped) creature (?:gets|has) .+?),? and (can't be blocked|can't be blocked by more than one creature|can block only creatures with flying)$/i)){const A=lstat0(m[1].replace(/^(.+? gets [^ ,]+), has /,'$1 and has '),d);if(A?.fx?.length===1&&!A.kw&&/^N:A,/.test(A.fx[0])){const a=A.fx[0].split(',');a[3]=(a[3]||'')+(/only/.test(m[2])?'E':/more/.test(m[2])?'O':'0');return{fx:[a.join(',')]}}return null}
  if(m=s.match(/^((?:Enchanted|Equipped) creature gets [+-]\d+\/[+-]\d+) and (doesn't untap during its controller's untap step)$/i)){const A=lstat0(m[1],d);if(A?.fx?.length===1){const a=A.fx[0].split(',');a[4]=(a[4]||'')+'e';return{fx:[a.join(',')]}}return null}
  /* "Equipped creature gets +2/+2 and has protection from red and from blue": N:xp per color */if(m=s.match(/^((?:Enchanted|Equipped) creature) (?:(gets [+-]\d+\/[+-]\d+) and )?has protection from (white|blue|black|red|green)((?: and from (?:white|blue|black|red|green))*)$/i)){const A=m[2]?lstat0(m[1]+' '+m[2],d):{fx:[]};return A?.fx&&!A.kw?{fx:[...A.fx,...[m[3],...m[4].split(' and from ').filter(Boolean)].map(c=>'N:xp,'+c[0].toUpperCase()+c.slice(1).toLowerCase())]}:null}
  /* only in one player's turns: the same static with ?my or ?^my */if(m=s.match(/^During (your turn|turns other than yours), ((?:equipped creature|creatures you control) (?:gets?|has|have) .+)$/i)){const A=lstat0(m[2][0].toUpperCase()+m[2].slice(1),d);return A?.fx?.length&&!A.kw&&A.fx.every(f=>/^N:[AN],/.test(f))?{fx:A.fx.map(f=>`N?${m[1]==='your turn'?'':'^'}my:`+f.slice(2).replace(/,-0(?=,)/g,',0'))}:null}
  if(/^As long as (?:enchanted|equipped) creature is .+, it gets an additional [+-]\d+\/[+-]\d+$/i.test(s))return lstat0(s.replace(' gets an additional ',' gets '),d);
  /* "Black creatures get +1/+1", "Creature tokens get -1/-1", "Creatures can't block": everybody's creatures */if(m=s.match(/^((?:White|Blue|Black|Red|Green|Colorless|Legendary|Nonlegendary|Artifact|Nonartifact|Nontoken) creatures|Creature tokens|Creatures(?: with flying)?) ((?:get|have) .+|can't block|can block only creatures with flying)$/)){if(/^(?:have|get)/.test(m[2])&&/"|\bfor each\b|where X/.test(m[2]))return null;const A=/^can/.test(m[2])?lstat0(m[1]+' you control have flying',d):lstat0(m[1]+' you control '+m[2],d);if(!A||A.kw||A.fx?.length!==1||!/^N:N,/.test(A.fx[0]))return null;const a=A.fx[0].split(',');while(a.length<6)a.push('');if(/^can/.test(m[2]))a[4]=/only/.test(m[2])?'E':'j';a[6]='A';for(const k of[2,3])if(a[k]==='-0')a[k]='0';if(a[1]&&!/Creature|token/.test(a[1]))a[1]+='.Creature';return{fx:[a.join(',')]}}
  if(/^(?:Each creature|Creatures) you control can't be blocked(?: by more than one creature)?$/i.test(s))return{fx:[`N:N,,0,0,${/more/.test(s)?'O':'0'},`]};
  /* everybody's spells */if(m=s.match(/^(White|Blue|Black|Red|Green|Colorless|Instant and sorcery|Creature|Artifact|Enchantment|Noncreature|Legendary) spells cost \{(\d)\} (less|more) to cast$/))return{fx:[`N:c,${{Noncreature:'nonCreature','Instant and sorcery':'Instant/Sorcery'}[m[1]]||m[1]},${m[3]==='less'?'-':''}${m[2]},A`]};
  if(/^~ enters tapped unless you control a basic land$/i.test(s))return{fx:['N:t,Basic']};
  if(m=s.match(/^(Noncreature|Creature|Artifact|Enchantment|Instant and sorcery) spells cost \{(\d)\} more to cast$/))return{fx:[`N:c,${{Noncreature:'nonCreature','Instant and sorcery':'Instant/Sorcery'}[m[1]]||m[1]},${m[2]},A`]};
  /* "Enchanted creature gets -1/-1 and can't block": both statics */if(m=s.match(/^(enchanted creature|equipped creature) gets ([+-]\d+\/[+-]\d+) and (can't (?:attack|block|attack or block))$/i)){const A=lstat0(m[1]+' gets '+m[2],d),B=lstat0(m[1]+' '+m[3],d);if(A?.fx&&B?.fx&&!A.kw&&!B.kw)return{fx:[...A.fx,...B.fx]}}/* "This spell costs {N} less to cast if it targets a tapped creature / a creature that was dealt damage this turn": the engine prices one creature target (request 2); only for a spell with exactly one target, a creature */if(m=s.match(/^~ costs \{(\d+)\} less to cast if it targets (a tapped creature|a creature that was dealt damage this turn)$/i)){const o=(d?.o||'').replace(/\([^)]*\)/g,'').split(/\\n|\n/).filter(x=>!/costs \{\d+\} less to cast if it targets/i.test(x)).join(' ');const T=o.match(/\btargets?\b/gi)||[];if(T.length!==1||!/\btarget creature\b(?! or| you| an opponent| your)/i.test(o))return null;return{fx:[`N:targetLess,${/tapped/i.test(m[2])?'tapped':'damaged'},${m[1]}`]}}if(m=s.match(/^(Your|Each opponent's) maximum hand size is (reduced|increased) by (one|two|three|four|five|six|seven|\d+)$/)){const n=ln(m[3]);if(n)return{fx:[`N:mhs,${m[2]==='reduced'?'-':'+'}${n}${m[1]==='Your'?'':',O'}`]}}if(m=s.match(/^Your maximum hand size is (one|two|three|four|five|six|seven|eight|nine|ten|eleven|\d+)$/)){const n={eight:8,nine:9,ten:10,eleven:11}[m[1]]??ln(m[1]);if(n)return{fx:[`N:mhs,=${n}`]}}if(/^Players have no maximum hand size$/.test(s))return{fx:['N:M,A']};if(m=s.match(/^You can't cast (creature|noncreature|permanent|artifact|instant|sorcery|enchantment) spells$/)){const f={creature:'Creature',noncreature:'nonCreature',permanent:'perm',artifact:'Artifact',instant:'Instant',sorcery:'Sorcery',enchantment:'Enchantment'}[m[1]];return{fx:[`N:nc,${f},Y`]}}if(/^During your turn, your opponents can't cast spells or activate abilities of artifacts, creatures, or enchantments$/.test(s))return{fx:['N:ycs','N:nca,Artifact/Creature/Enchantment,,,t']};if(/^You can't lose the game and your opponents can't win the game$/.test(s))return{fx:['N:ncl']};if(m=s.match(/^(Creature|Green|Blue|Black|Red|White|Noncreature)? ?spells( you control)? can't be countered$/i)){const F={creature:'Creature',green:'Green',blue:'Blue',black:'Black',red:'Red',white:'White',noncreature:'nonCreature'}[(m[1]||'').toLowerCase()]||'';if(m[2]||F==='Creature')return{fx:[`N:ucn,${F}${m[2]?'':',A'}`]}}if(m=s.match(/^(.+?) don't untap during their controllers' untap steps$/)){const q=lnp(m[1]);if(q&&q.who==='A'&&!q.other&&q.flt&&!/[!:;,]|chosen/.test(q.flt)&&!/chosen|with .* counters/.test(m[1]))return{fx:[`N:dnu,${q.flt}`]}}if(/^Nonbasic lands are Mountains$/.test(s))return{fx:['N:bmn']};if(/^If ~ would die, exile it instead$/.test(s))return{fx:['N:dxi']};if(/^If ~ would be put into a graveyard from anywhere, exile it instead$/.test(s))return{fx:['N:dxi,A']};if(m=s.match(/^(.+?) can't attack you( or planeswalkers you control)?$/)){const q=/^(?!enchanted|equipped|target|~|it$|they$|that)/i.test(m[1])&&lnp(m[1]);if(q&&q.ts==='c'&&q.who==='A'&&!q.other)return{fx:[`N:ncat,${q.flt||'Creature'}${m[2]?',p':''}`]}}if(/^If ~ would be put into a graveyard from anywhere, reveal ~ and shuffle it into its owner's library instead$/.test(s))return{fx:['N:shl']};if(m=s.match(/^(Each player|You) can't cast more than one (noncreature )?spell each turn$/))return{fx:[`N:one,${m[2]?'n':''},${m[1]==='You'?'Y':'A'}`]};if(/^Untap ~ during each other player's untap step$/.test(s))return{fx:['N:sdu,S']};if(m=s.match(/^Activated abilities of (artifacts|creatures|artifacts and creatures|artifacts, creatures, and planeswalkers) can't be activated( unless they're mana abilities)?$/)){const F={artifacts:'Artifact',creatures:'Creature','artifacts and creatures':'Artifact/Creature','artifacts, creatures, and planeswalkers':'Artifact/Creature/Planeswalker'}[m[1]];return{fx:[`N:nca,${F},A${m[2]?',n':''}`]}}if(m=s.match(/^All (artifacts|creatures) have "At the beginning of your upkeep, sacrifice ~ unless you pay \{(\d+)\}\."$/))return{fx:[`N:upA,${m[1]==='artifacts'?'Artifact':'Creature'},${m[2]}`]};s=s.replace(/^((?:Enchanted|Equipped) creature) attacks each combat if able$/,'$1 has attacks each combat').replace(/^((?:Enchanted|Equipped) creature gets [+−-]\d+\/[+−-]\d+), has ([a-z ]+?),? and attacks each combat if able$/,'$1 and has $2, attacks each combat').replace(/^((?:Enchanted|Equipped) creature gets [+−-]\d+\/[+−-]\d+) and attacks each combat if able$/,'$1 and has attacks each combat');
  // an Aura or Equipment grants a triggered ability: "Enchanted creature has "Whenever ~ attacks, …"" is the same as "Whenever enchanted creature attacks, …" when the effect doesn't name the creature
  if((m=s.match(/^(Enchanted|Equipped) creature (?:gets ([+−-]\d+)\/([+−-]\d+) and )?has "(?:When|Whenever) ~ (attacks|deals combat damage to a player), ([^"]+)"$/))&&!/~|\bits?\b|\bthat creature\b/i.test(m[5])){const r=learn({n:'Granted Trigger',t:d?.t||'Enchantment',cost:'',o:`Whenever ${m[1].toLowerCase()} creature ${m[4]}, ${m[5]}`});if(!r.un.length&&r.fx.length&&!r.kw)return{fx:[...(m[2]?[`N:A,${m[2].replace('−','-').replace('+','')},${m[3].replace('−','-').replace('+','')},,`]:[]),...r.fx.filter(x=>x!=='N:K,+')]}}
if((m=s.match(/^As long as ([^,]+), (~|it) ((?:gets|has) .+)$/))&&(m[2]==='~'||!/Aura|Equipment/.test(d?.t||'')&&lasl(m[1])))s='~ '+m[3]+' as long as '+m[1];
  if(m=s.match(/^Untap all (.+?) you control during each other player's untap step$/i)){q=lnp(m[1].replace(/ and /,' and/or '));return q&&!/[!:;]/.test(q.flt)?{fx:['N:sdu,'+(q.flt==='Permanent'?'':q.flt)]}:null}
  if(m=s.match(/^Prevent all (combat )?damage that would be dealt to ~ by (.+)$/i)){let F=null;if(/^creatures it's blocking$/i.test(m[2]))F='@bd';else if(/^creatures blocking it$/i.test(m[2]))F='@bg';else{const q=lnp(m[2].replace(/ sources$/i,' permanents'));if(q&&!/[!:;]/.test(q.flt)&&q.flt)F=q.flt}return F?{fx:[`N:npd,${m[1]?'c':''},${F}`]}:null}
  if(m=s.match(/^Prevent all (combat )?damage that would be dealt to ~$/i))return{fx:['N:npd'+(m[1]?',c':'')]};
  if(m=s.match(/^Prevent all (combat )?damage that would be dealt to and dealt by ~$/i))return{fx:['N:npd'+(m[1]?',c':''),'N:sd,0,S,A'+(m[1]?',c':'')]};
  if(m=s.match(/^Each ((?:[a-z-]+ )?creature) spell you cast has emerge\. The emerge cost is equal to its mana cost$/i)){q=lnp(m[1]);return q&&!q.other?{fx:[`N:gemg,${q.flt}`]}:null}
  if(m=s.match(/^If ~ was kicked, (?:it|~) enters with (\w+) \+1\/\+1 counters? on it$/i)){const n=ln(m[1]);return n?{fx:[`N?kik:e,${n}`]}:null}
  /* one target spell, cheaper for some targets (request 87); learn() drops it unless the spell has exactly one such target */
  if(m=s.match(/^~ has flash as long as (.+)$/i)){const k=lasl(m[1]);return k?{fx:[`N?${k}:B,0,0,f`]}:null}
  if(m=s.match(/^Spells your opponents cast that target ~ cost (?:\{(\d+)\} more|an additional (\d+) life) to cast$/))return{fx:[m[1]?'N:tgc,'+m[1]:`N:tgc,0,${m[2]}`]};
  if(m=s.match(/^(.+? you control(?: with \w+)?) have "Spells your opponents cast that target (?:~|this creature|this permanent) cost \{(\d+)\} more to cast\.?"$/)){q=lnp(m[1].toLowerCase());return q&&q.who==='Y'&&!q.other&&!/[!:;,]/.test(q.flt)?{fx:[`N:tga,${q.flt},${m[2]}`]}:null}
  if((m=s.match(/^~ costs \{(\d+)\} less to cast if it targets an? (.+)$/i))){const t=m[2].toLowerCase();if(t==='tapped creature')return{fx:['N:targetLess,tapped,'+m[1]]};q=lnp(m[2]);return q&&q.who==='A'&&!q.other&&q.ts!=='l'&&!/ card|spell|whose|controls?\b/.test(t)&&q.flt&&!/[!:;#,]/.test(q.flt)?{fx:[`N:targetLess,${q.flt.replace(/\.Creature$/,'')},${m[1]}`]}:null}
  /* request 212: colored reductions, "if CONDITION" in front, "during your end step", the difference to the starting life */
  if(m=s.match(/^If (.+?), (~ costs \{.+?\} less to cast)$/i))s=m[2]+' if '+m[1];
  if(m=s.match(/^If your life total is less than your starting life total, ~ costs \{X\} less to cast, where X is the difference/i)||s.match(/^~ costs \{X\} less to cast, where X is the difference if your life total is less than your starting life total$/i))return{fx:['N:r,diff!lifeStart!lifeTotal']};
  if(m=s.match(/^~ costs? ((?:\{(?:\d+|[WUBRG])\})+) less to cast (if|as long as|during|for each) (.+)$/i)){
    const S=m[1].match(/[^{}]+/g),g=S.filter(x=>/\d/.test(x))[0],pips=S.filter(x=>!/\d/.test(x)).join(''),w=m[2].toLowerCase();
    if(w!=='for each'||pips){
      if(w==='for each'){if(g)return null;const n=lcount(m[3]);return n?{fx:[`N:r,${n},${pips}`]}:null}
      if(w==='if'&&/^it targets\b/i.test(m[3]))return null;
      const c=w==='during'?({'your end step':'endY','your turn':'my'})[m[3].toLowerCase()]:lasl(m[3]);
      return c?{fx:[...(g?[`N?${c}:r,${g}`]:[]),...(pips?[`N?${c}:r,1,${pips}`]:[])]}:null}}
  /* request 213: "… causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time" */
  if(m=s.match(/^If (.+?) (attacking|dying|entering(?: the battlefield)?(?: under your control)?|dealing combat damage to a player|gaining life|drawing a card|casting or copying an instant or sorcery spell|becoming the target of a spell or ability) causes a triggered ability of a permanent you control to trigger, (?:that ability|it) triggers an additional time$/i)){
    let who=m[1].toLowerCase(),mine=/ you control$/.test(who)||/under your control$/i.test(m[2]);who=who.replace(/ you control$/,'').replace(/^an? /,'');const C={a:'k',d:'d',e:'e',c:'c',g:'g',b:'t'}[m[2][0].toLowerCase()],cause=/^dealing/i.test(m[2])?'h':/^drawing/i.test(m[2])?'w':C;
    if(cause==='c')return who==='you'?{fx:['N:xtr,c,Instant/Sorcery,,m']}:null;if(cause==='g')return who==='you'?{fx:['N:xtr,g']}:null;if(cause==='w')return who==='player'?{fx:['N:xtr,w']}:null;
    if('kdh'.includes(cause)&&who!=='creature')return null;
    const T=who==='permanent'||'kdh'.includes(cause)?'':who.split(' or ').map(x=>x[0].toUpperCase()+x.slice(1)).join('/');if(T&&!/^[A-Z][a-z]+(?:\/[A-Z][a-z]+)*$/.test(T))return null;
    return{fx:[('N:xtr,'+cause+','+T+',,'+(mine?'m':'')).replace(/,+$/,'')]}}
  if(m=s.match(/^(Permanents|(?:[A-Z][a-z]+ and )?[Cc]reatures) entering( or dying)? don't cause abilities( of permanents your opponents control)? to trigger$/)){
    const T=m[1]==='Permanents'?'':m[1].split(' and ').map(x=>x[0].toUpperCase()+x.slice(1).replace(/s$/,'')).join('/');return{fx:[`N:nbt,${m[2]?'ed':'e'},${T},${m[3]?'O':'A'}`]}}
  if(m=s.match(/^If (?:an ability|a triggered ability) of (.+?) (?:triggers|you control triggers|triggers while (you control .+)), (?:that ability|it) triggers an additional time$/i)){
    const c=m[2]?lasl(m[2]):'';if(c==null||c.includes('&'))return null;let w=m[1].replace(/ you control$/i,''),o=/^another /i.test(w);const h=c?`N?${c}:xtr,,,`:'N:xtr,,,';if(/^equipped creature$/i.test(w))return{fx:[h+'@x']};
    if(/^~ or an equipment attached to it$/i.test(w))return{fx:[h+'@a']};if(/you control of the chosen type$|of the chosen type$/i.test(w))return/creature/i.test(w)?{fx:[h+'@t'+(o?',o':'')]}:null;
    const q=lnp(w.replace(/^an? |^another /i,'').replace(/ you control(?= with )/,''));return q&&q.who!=='O'&&!q.other&&q.flt&&!/[!:;,#]/.test(q.flt)?{fx:[h+q.flt+(o?',o':'')]}:null}
  if(m=s.match(/^~ costs \{(\d+)\} less to cast if (.+)$/i)){const c=lasl(m[2]);return c?{fx:[`N?${c}:r,${m[1]}`]}:null}
  if(m=s.match(/^~'s (?:(power) is|power and toughness are each) equal to (.+?)(,? and its toughness is equal to that number plus 1)?$/)){
    const z=(d.pt||'').split('/'),plus=!!m[3],ok=z[0]==='*'&&(plus?m[1]&&/^(?:1\+\*|\*\+1)$/.test(z[1]||''):m[1]?/^\d+$/.test(z[1]||''):z[1]==='*'),c=ok?lsize(m[2],d.n):null;
    if(c&&!/[;:](?!\w+$)/.test(c)&&!/^(?:t[pmt]|T[pmt]|op|@|wk)$/.test(c))return{fx:['N:p,'+c]}}
  /* "~'s power and toughness are each equal to the number of lands you control" (request 171): N:p,COUNT, the size in the corner says which side it fills; "1 plus" is part of that size ("1+*") */
  if(m=s.match(/^(?:[A-Z][\w' ]+ — )?~'s (?:(power) is|power and toughness are each) equal to (?:(\d+) plus )?(twice )?(.+)$/)){const z=(d.pt||'').split('/'),own=m[2]?m[2]+'+*':'*',ok=z[0]===own&&(m[1]?/^\d+$/.test(z[1]||''):z[1]===own);
    /* "other Rats on the battlefield" on a Rat: all of them minus itself */const w=m[4].match(/^the number of other (\w+) (you control|on the battlefield)$/),self=w&&lnp(w[1]);
    let c=!ok?null:w?self&&(d.t||'').split(' ').includes(self.flt)?lcount('the number of '+w[1]+' '+w[2]):null:/\bother\b.*(?:battlefield|control)/.test(m[4])?null:lcount(m[4]);if(c&&w)c+='+-1';return c&&!/[;:]/.test(c)&&!/^(?:t[pmt]|T[pmt]|op|@|wk)$/.test(c)?{fx:['N:p,'+c+(m[3]?'*2':'')]}:null}
  if(m=s.match(/^(~|Equipped creature|Enchanted creature) gets ([+-])X\/([+-])([X0]), where X is (.+)$/)){
    const own=m[1]==='~',t=m[5];
    if(m[2]===m[3]||m[4]==='0'){const c=!own&&/\b(?:its|it)\b/.test(t)?null:lsize(t,d.n);
      if(c&&!/^(?:t[pmt]|T[pmt]|op|@|wk)$|[;]/.test(c)){const v=(m[2]==='-'?'-':'')+c;return{fx:[own?`N:B,${v},${m[4]==='0'?0:v}`:`N:A,${v},${m[4]==='0'?0:v},,`]}}}}
  if(/^You may cast ~ as though it had flash\. If you cast it any time a sorcery couldn't have been cast, the controller of the permanent it becomes sacrifices it at the beginning of the next cleanup step$/.test(s))return{kw:'f',fx:['N:sfl']};
  if(m=s.match(/^~ enters with (.+?) on it if ~ was kicked$/))s='If ~ was kicked, ~ enters with '+m[1]+' on it';
  if(/^If ~ was kicked, ~ can't be countered$/.test(s))return{fx:['N?kik:ucs']};
  if(m=s.match(/^If (.+), ~ can't be countered$/)){const c=lasl(m[1]);if(c&&!c.includes('&'))return{fx:[`N?${c}:ucs`]}}
  if(/^~ attacks each combat if able$/i.test(s))return{kw:'A'};if(/^~ can block only creatures with flying$/i.test(s))return{kw:'E'};if(/^~ doesn't untap during your untap step$/i.test(s))return{kw:'e'};
  if(/^While voting, you (?:get an additional vote|may vote an additional time)$/i.test(s))return{fx:['N:vx']};
  // "~ gets +N/+N (and has K) as long as you control …" / "~ has K as long as …" → conditional static on itself
  if(m=s.match(/^~ can't (attack|block|attack or block) (unless|if|as long as) (?!defending player)(.+)$/i)){const k={attack:'7',block:'j','attack or block':'7j'}[m[1].toLowerCase()],c=lasl(m[3]);return c&&!c.includes('&')?{fx:[`N?${/unless/i.test(m[2])?'^':''}${c}:B,0,0,${k}`]}:null}
  if(/^~ can't attack or block$/i.test(s))return{kw:'7j'};if(/^~ can't attack$/i.test(s))return{kw:'7'};
  if(m=s.match(/^~ can't be blocked as long as (.+)$/i)){const c=lasl(m[1]);return c?{fx:[`N?${c}:B,0,0,0`]}:null}
  s=s.replace(/^(~ gets [+−-]\d+\/[+−-]\d+), has ([a-z ]+?),? and attacks each combat if able( as long as .+)$/i,'$1 and has $2, attacks each combat$3');if(m=s.match(/^~ (?:gets ([+−-]\d+)\/([+−-]\d+)(?:,? and has ([a-z ,]+?)|( and can't block))?|has ([a-z ,]+?)) as long as (.+)$/i)){let kw=m[3]||m[5]?lkw(m[3]||m[5]):'';if(kw==null)return null;if(m[4])kw+='j';const c=lasl(m[6]);if(!c)return null;const[a,b]=m[1]?[m[1],m[2]].map(x=>x.replace('−','-').replace('+','')):['0','0'];return{fx:[`N?${c}:B,${a},${b},${kw}`]}}
  if(/^~ can attack as though it didn't have defender$/i.test(s))return{fx:['N:adq']};if(m=s.match(/^As long as (.+?), (?:~|it) can attack as though it didn't have defender$/i)){const c=lasl(m[1]);return c?{fx:[`N?${c}:adq`]}:null}
  // goad from an Aura or Equipment: flag g on the attached creature
  if(m=s.match(/^(Enchanted|Equipped) creature is goaded$/i))return{fx:['N:A,0,0,,g']};
  if(m=s.match(/^(Enchanted|Equipped) creature (gets [+−-]\d+\/[+−-]\d+|has [^,]+?)(?:, (has [^,]+?))?,? and is goaded$/i)){const r=lstat(`${m[1]} creature ${m[2]}${m[3]?' and '+m[3]:''}`,d);const f=r?.fx;return f?.length===1&&/^N:A,[^,]*,[^,]*,[^,]*,[^,]*$/.test(f[0])&&!r.kw?{fx:[f[0]+'g']}:null}
  if(/^~ enters tapped$/.test(s))return{kw:'t'};if(/^~ enters tapped unless a player has 13 or less life$/.test(s))return{fx:['N:t,l13']};if(/^~ enters tapped unless your opponents control eight or more lands$/.test(s))return{fx:['N:t,ol8']};
  if(m=s.match(/^As long as your devotion to (white|blue|black|red|green)(?: and (white|blue|black|red|green))? is less than (\w+), ~ isn't a creature$/i)){const C={white:'W',blue:'U',black:'B',red:'R',green:'G'},n=ln(m[3]);return n?{fx:[`N:god,${C[m[1].toLowerCase()]}${m[2]?C[m[2].toLowerCase()]:''},${n}`]}:null}
  if(m=s.match(/^(Other )?(.+?) you control attack each combat if able$/)){const q=lnp(m[2]);if(!q||q.who==='O'||/[!:;]/.test(q.flt))return null;const F=q.flt.split('/').map(x=>x==='Creature'?'':x.replace('Creature.','').replace('.Creature','')).join('/');return{fx:[`N:N,${F},0,0,A,${m[1]?'o':''}`]}}
  // attack taxes: Ghostly Prison, Propaganda, Sphere of Safety; Auras like Brainwash and Cowed by Wisdom
  if(m=s.match(/^((?:[A-Z][a-z]+ )?)[Cc]reatures can't attack (you|you or planeswalkers you control|planeswalkers you control) unless their controller pays \{(\d+|X|W\/P)\} for each (?:creature they control that's attacking (?:you|a planeswalker you control)|of those creatures)(?:, where X is (?:the number of )?(.+?))?$/)){
    let a=m[3]==='W/P'?'wp':m[3];
    if(a==='X'){
      if(m[4]==='basic land types among lands you control')a='domain';
      else{const q=m[4]&&lnp(m[4]);if(!q||q.who!=='Y'||/[!:;]/.test(q.flt))return null;a='n'+q.flt}
    }else if(m[4])return null;
    const q=m[1]&&lnp(m[1].toLowerCase()+'creatures');
    if(m[1]&&(!q||/[,!:;@]/.test(q.flt)))return null;
    const scope=m[2]==='you'?'':m[2][0]==='y'?'w':'W';
    return{fx:['N:atx,'+a+(q||scope?','+(q?q.flt:''):'')+(scope?','+scope:'')]};
  }
  if(m=s.match(/^Enchanted creature can't attack( or block)? unless its controller pays \{(\d+)\}( for each card in your hand)?$/))return{fx:[`N:atxe,${m[3]?(m[2]==='1'?'hn':null):m[2]}${m[1]?',b':''}`].filter(x=>!x.includes('null'))};
  {const w=lnamedStatic(s);if(w)return{fx:w}}
  if(/^As ~ enters, choose a creature type$/.test(s))return{fx:['N:cct']};
  if(/^Skip your draw step$/.test(s))return{fx:['N:skd']};if(m=s.match(/^(Players|Your opponents) can't gain life$/))return{fx:['N:ngl,'+(m[1]==='Players'?'A':'O')]};
  if(/^If ~ is in your opening hand, you may begin the game with it on the battlefield$/.test(s))return{fx:['N:ley']};
  if(/^You may cast ~ from your graveyard$/.test(s)&&/Creature|Artifact|Enchantment/.test(d.t)&&!/Instant|Sorcery/.test(d.t))return{fx:[`N:f,gc,${d.cost||'0'}|`]};if(m=s.match(/^~ can't attack unless defending player controls an? (Plains|Island|Swamp|Mountain|Forest)$/))return{fx:['N:atu,'+m[1]]};if(/^Whenever ~ deals damage, you gain that much life$/.test(s))return{kw:'L'};if(m=s.match(/^When you control no (other )?(Plains|Islands|Swamps|Mountains|Forests|artifacts|creatures|enchantments), sacrifice ~$/)){const w=m[2];if(!m[1]&&/^[a-z]/.test(w)&&new RegExp('\\b'+w.slice(0,-1)+'\\b','i').test(d.t))return null;return{fx:['N:nos,'+(w==='Plains'?'Plains':w[0].toUpperCase()+w.slice(1,-1))]}}if(m=s.match(/^~ enters tapped unless you control (?:a|an) (\w+)(?: or (?:a|an) (\w+))?$/))return{fx:['N:t,'+[m[1],m[2]].filter(Boolean).join('/')]};
  if(/^~ enters tapped unless you control two or more other lands$/.test(s))return{fx:['N:t,s2']};if(/^~ enters tapped unless you control two or fewer other lands$/.test(s))return{fx:['N:t,f2']};if(/^If you control two or more other lands, ~ enters tapped$/.test(s))return{fx:['N:t,f1']};if(/^As ~ enters, you may pay 2 life\. If you don't, it enters tapped$/.test(s))return{fx:['N:t,$']};
  if(/^~ can't be blocked by more than one creature$/i.test(s))return{kw:'O'};
  /* request 239/241: play from the top, the first or second spell each turn, spells from anywhere but the hand, twice as many tokens */
  if(/^play with the top card of your library revealed$/i.test(s))return{fx:['N:ltop,R']};
  if(m=s.match(/^you may play lands (?:from|and cast (?:(.+?) )?spells from) the top of your library$/i)){if(/ from the top/i.test(s)&&!/ and cast /i.test(s))return{fx:['N:tp,Land']};if(!m[1])return{fx:['N:tp,']};q=lnp(m[1]+' card');return q&&q.flt&&!q.other&&!/[!:;,#@]/.test(q.flt)?{fx:[`N:tp,Land/${q.flt}`]}:null}
  if(m=s.match(/^you may cast (?:(.+?) )?spells from the top of your library$/i)){if(!m[1])return{fx:['N:tp,nonLand']};q=lnp(m[1]+' card');return q&&q.flt&&!q.other&&!/[!:;,#@]/.test(q.flt)?{fx:['N:tp,'+q.flt.split('/').map(x=>/^non(?!Land)/.test(x)&&!/\.nonLand/.test(x)?x+'.nonLand':x).join('/')]}:null}
  if(m=s.match(/^the (first|second) (?:(.+?) )?spell you cast (?:each turn|during (each of your turns))(?: costs \{(\d)\} less to cast)?( and)?(?: can be cast as though it had flash)?$/i)){
    if(m[2]&&/face-down|kicked|historic/i.test(m[2]))return null;const fl=/as though it had flash$/i.test(s);if(!m[4]&&!fl||m[4]&&fl&&!m[5])return null;
    q=m[2]?lnp(m[2]+' card'):{flt:''};if(!q||q.other||m[2]&&!q.flt||/[!:;,#@]|caepl/.test(q.flt))return null;
    const c=`N?${m[3]?'my&':''}fst!${q.flt}!${/^f/i.test(m[1])?1:2}:`;return{fx:[...(m[4]?[`${c}c,${q.flt},-${m[4]},Y`]:[]),...(fl?[`${c}fls,${q.flt}`]:[])]}}
  if(m=s.match(/^you may cast the (first|second) (?:(.+?) )?spell you cast each turn as though it had flash$/i)){q=m[2]?lnp(m[2]+' card'):{flt:''};return q&&!q.other&&!/[!:;,#@]/.test(q.flt)?{fx:[`N?fst!${q.flt}!${/^f/i.test(m[1])?1:2}:fls,${q.flt}`]}:null}
  if(m=s.match(/^spells you cast from anywhere other than your hand cost \{(\d)\} less to cast$/i))return{fx:[`N:c,nhand,-${m[1]},Y`]};
  if(/^if one or more tokens would be created under your control, twice that many of those tokens are created instead$/i.test(s))return{fx:['N:tdb']};
  if(/^You may look at the top (?:card )?of your library any time$/i.test(s))return{fx:['N:ltop']};
  if(/^You have hexproof$/i.test(s))return{fx:['N:phx']};
  // requests 304 and 308: "If ~ would enter, … instead", spells that can't be countered, retrace for other cards
  if(m=s.match(/^If ~ would enter, (you may discard|sacrifice) (an?|two) (untapped )?(.+?)( card)? instead\. If you do, put ~ onto the battlefield\. If you don't, put it into its owner's graveyard$/)){q=lnp(m[4].replace(/s$/,m[4]==='Plains'?'s':'')+(m[5]||''));return q?.flt&&!q.other&&!/[!:;,]/.test(q.flt)?{fx:[`N:ife,${/^you/.test(m[1])?'d':'s'},${m[3]?'untapped.':''}${q.flt},${m[2]==='two'?2:1}`]}:null}
  if(m=s.match(/^(?:(.+?) )?spells( you control)?(?: with (power \d or greater))? can't be countered$/i)){const L=(m[1]||'').replace(/,? and | or /g,', ').split(', ').filter(Boolean),F=L.map(x=>lnp(x.toLowerCase().replace(/^([a-z])/,(z,c)=>/^(creature|enchantment|artifact|instant|sorcery|planeswalker|historic|legendary|blue|green|red|white|black|colorless|multicolored)$/i.test(x)?c:c.toUpperCase())+(m[3]?' with '+m[3]:'')+' card')?.flt);
    if(F.some(x=>!x||/[!:;,@/]/.test(x)))return null;return{fx:[`N:ucn,${F.join('/')}${m[2]?'':',A'}`]}}
  if(m=s.match(/^(During your turn, )?(.+?) cards in your graveyard have retrace$/i)){q=lnp(m[2].replace(/ and /g,' or ')+' card');return q?.flt&&!q.other&&!/[!:;,]/.test(q.flt)?{fx:[`N${m[1]?'?my':''}:rtr,${q.flt}${/permanent/i.test(m[2])?'.perm':''}`]}:null}
  if(/^you may activate loyalty abilities of planeswalkers you control on any player's turn any time you could cast an instant$/i.test(s))return{fx:['N:ist,L']}; // an emblem
  if(/^Your life total can't change$/i.test(s))return{fx:['N:lkt']};
  if(m=s.match(/^(If you control a creature, )?damage that would reduce your life total to less than 1 reduces it to 1 instead$/i))return{fx:[m[1]?'N?ctl!Creature!1:lflr':'N:lflr']};
  if(/^You can't win the game and your opponents can't lose the game$/i.test(s))return{fx:['N:nwn','N:ncl,O']};
  if(m=s.match(/^All (Slivers) have "([^"]+)"$/)){if(/\bAdd\b/.test(m[2])){const g=m[2].match(/^\{T\}: Add ((?:\{[WUBRGC]\})+|one mana of any color)\.$/);if(!g)return null;const M=g[1].match(/[WUBRGC]/g)||[];if(M.length&&new Set(M).size>1)return null;return{fx:[`N:gm,Sliver,${M.length?M[0]:'WUBRG'}${M.length>1?','+M.length:''}`]}}const r=learn({n:'Granted Ability',t:'Creature',cost:'',pt:'1/1',o:m[2]});if([].concat(r.un||[]).length||r.kw||r.fx.length!==1||/[@;]/.test(r.fx[0])||!/^a/.test(r.fx[0])||/qc/.test(r.fx[0]))return null;return{fx:[`N:ga,Sliver,${r.fx[0].replace(/,/g,'@')},,A`]}} /* the old Slivers: every Sliver on the battlefield */if(m=s.match(/^All (.+?) (?:get ([+−-]\d+)\/([+−-]\d+)(?: and have (.+))?|have (.+))$/i)){q=lnp(m[1]);if(!q||q.who!=='A'||!/Creature/.test(q.flt)&&(!/^[A-Z][a-z]+$/.test(q.flt)||/^(Land|Artifact|Enchantment|Planeswalker|Permanent|Battle)$/.test(q.flt))||/[!:;]/.test(q.flt))return null;const F=q.flt.split('/').map(x=>x==='Creature'?'':x.replace('Creature.','').replace('.Creature','')).join('/');k=m[4]||m[5]?lkw(m[4]||m[5]):'';if(!k&&k!=='')return null;if(k==null)return null;const[a,b]=m[2]?[m[2],m[3]].map(x=>x.replace('−','-').replace('+','')):['0','0'];return{fx:[`N:N,${F},${a},${b},${k},,A`]}}
  if(m=s.match(/^(?:other )?creatures your opponents control get ([+−-]\d+)\/([+−-]\d+)$/i)){const[a,b]=[m[1],m[2]].map(x=>x.replace('−','-').replace('+',''));return{fx:[`N:N,Creature,${a},${b},,,O`]}}
  if(/^If you would draw a card while your library has no cards in it, you win the game instead$/i.test(s))return{fx:['N:lmw']};
  if(/^If you control a commander, you may cast (?:this spell|~) without paying its mana cost$/.test(s))return{fx:['N?cmd:aw,0|']};
  if(m=s.match(/^If you would gain life, you gain (twice that much life|that much life plus (\d+)) instead$/))return{fx:['N:lgm,'+(m[2]?'+'+m[2]:'x2')]};
  if(/^You may choose not to untap ~ during your untap step$/i.test(s))return{fx:['N:nun']};  if(m=s.match(/^Ward—(Collect evidence|Blight) (\d+)$/i))return{kw:'W',fx:[`N:wd,|&${/^B/i.test(m[1])?'b':'e'}!${m[2]}`]};if(/^Ward—Discard a card$/i.test(s))return{kw:'W',fx:['N:wd,|&D!1']};if(m=s.match(/^Ward—Pay (\d+) life$/i))return{kw:'W',fx:['N:wd,|p'+m[1]]};
  if(m=s.match(/^If ([^,]+), you may (?:pay ((?:\{[0-9WUBRGC]\})+) rather than pay ~'s mana cost|cast (?:this spell|~) without paying its mana cost)$/i)){const c=lasl(m[1]);return c?{fx:[`N?${c}:aw,${m[2]?lcost(m[2].toUpperCase()):'0'}|`]}:null}
  if(m=s.match(/^You may pay ((?:\{[0-9WUBRGCX]\})+) rather than pay ~'s mana cost$/i))return{fx:[`N:aw,${lcost(m[1].toUpperCase())}|`]};
  // "When ~ enters / At the beginning of your upkeep, sacrifice it unless you discard …, sacrifice …, return … you control": optional payment, then sacrifice if it wasn't paid (as The Gitrog Monster)
  if(m=s.match(/^(When ~ enters|At the beginning of your upkeep), sacrifice (?:it|~|him|her) unless you (.+)$/i)){const T=/^When/.test(m[1])?'e':'u',w=m[2].replace(/^pay ((?:\{[^}]+\})+)$/i,'$1');const c=T==='u'&&/^(\{[0-9WUBRGC]\})+$/i.test(w)?null:lac(w);/* one land or permanent to sacrifice, return or tap and plain mana stay with the older forms (sux, k, su) */if(c&&!/x/.test(c.split('|')[1])&&/&D!|&c!|&[SR]![^!&]+!([2-9]|\d\d)|\|p\d/.test(c))return{fx:[`${T}~${c.slice(1)}:nop`,`${T}?>^did:ss`]}}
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
  if(m=s.match(/^Enchanted land has "\{T\}: Add (one mana of any color|two mana of any one color|three mana of any one color|((?:\{[WUBRGC]\})+))\.?"$/)){const k=m[2]?m[2].match(/[WUBRGC]/g):null;if(k&&new Set(k).size>1)return null;return{fx:[`N:lm,${k?k[0]:'WUBRG'},${k?k.length:/^two/.test(m[1])?2:/^three/.test(m[1])?3:1}`]}}
  {const CL={white:'W',blue:'U',black:'B',red:'R',green:'G',colorless:'-'},col=x=>x?x.split(' and ').map(y=>CL[y]).join(''):'';let q;
   if(q=s.match(/^Enchanted creature loses all abilities and is an? ((?:(?:white|blue|black|red|green|colorless)(?: and (?:white|blue|black|red|green))? )?)([A-Z][a-z]+(?: artifact)?)(?: creature)? with base power and toughness (\d+\/\d+)(?: named [^,]+)?$/))return{fx:[`N:lza,${q[2]},${q[3]},${col(q[1].trim())},`]};
   if(q=s.match(/^Enchanted creature is an? ([A-Z][a-z]+) with base power and toughness (\d+\/\d+) and loses all abilities$/))return{fx:[`N:lza,${q[1]},${q[2]},,`]};
   if(q=s.match(/^Enchanted creature loses all abilities and has base power and toughness (\d+\/\d+)$/))return{fx:[`N:lza,,${q[1]},,`]};
   if(q=s.match(/^Enchanted creature has base power and toughness (\d+\/\d+), has defender, and loses all other abilities$/))return{fx:[`N:lza,,${q[1]},,d`]};
   if(q=s.match(/^Enchanted creature gets -(\d+)\/-0 and loses all abilities$/))return{fx:['N:lza,,,,',`N:A,-${q[1]},0,,`]};
   if(/^Enchanted (?:creature|permanent) loses all abilities and doesn't untap during its controller's untap step$/.test(s))return{fx:['N:lza,,,,','N:A,0,0,e,']};
   if(/^Enchanted creature loses all abilities and can't attack or block$/.test(s))return{fx:['N:lza,,,,','N:A,0,0,,ab']}}
  if(m=s.match(/^(.+?) you (?:control|own) have "\{T\}: Add ((?:\{[WUBRGC]\})+|one mana of any color)\."$/)){const q=lnp(m[1]+' you control');if(!q||q.ts!=='c'||q.who!=='Y'||q.other)return null;const M=m[2].match(/[WUBRGC]/g)||[];if(M.length&&new Set(M).size>1)return null;return{fx:[`N:gm,${q.flt},${M.length?M[0]:'WUBRG'}${M.length>1?','+M.length:''}`]}} // creatures you control have a mana ability (sources() in the engine)
  if(m=s.match(/^((?:other )?.+?) you (?:control|own) have "([^"]+)"$/i)){const q=lnp(m[1]+' you control');if(!q||q.who!=='Y'||/named ~|\bAdd\b/.test(m[2]))return null;const r=learn({n:'Granted Ability',t:q.ts==='c'?'Creature':'Artifact',cost:'',pt:'1/1',o:m[2]});if([].concat(r.un||[]).length||r.kw||r.fx.length!==1||/[@;]/.test(r.fx[0])||!/^a/.test(r.fx[0])||/qc/.test(r.fx[0]))return null;return{fx:[`N:ga,${q.flt},${r.fx[0].replace(/,/g,'@')}${q.other?',o':''}`]}} // permanents you control have an activated ability (grants() in the engine)
  if(m=s.match(/^(?:Enchanted|Equipped) creature has "([^"]+)"$/)){const r=learn({n:'Granted Ability',t:'Creature',cost:'',pt:'1/1',o:m[1]});if([].concat(r.un||[]).length||r.kw||r.fx.length!==1||/[@;]/.test(r.fx[0])||!/^a/.test(r.fx[0])||/qc/.test(r.fx[0]))return null;return{fx:['N:ga,X,'+r.fx[0].replace(/,/g,'@')]}} // an ability the Aura or Equipment grants (grants() in the engine)
  if(m=s.match(/^Cast (?:this spell|~) only (during the declare attackers step and only if you've been attacked this step|during combat|during combat before blockers are declared|during combat after blockers are declared|during the declare blockers step)$/))return{fx:['N:cco,'+({'during combat':'cmb','during combat before blockers are declared':'pre','during combat after blockers are declared':'post','during the declare blockers step':'post'}[m[1]]||'atk')]};
  if(/^~ can't be blocked except by two or more creatures$/.test(s))return{kw:'M'}; // the same rule as menace
  if(/^~ can't be blocked except by three or more creatures$/.test(s))return{kw:'3'};
  if(/^This effect doesn't remove ~$/.test(s))return{fx:[]}; // the Ward Auras: protection from a color does not knock off the Aura itself
  if(m=s.match(/^(?:Enchanted|Equipped) creature has protection from (white|blue|black|red|green|multicolored|creatures)(?: and from (white|blue|black|red|green))?$/)){const C=x=>x==='multicolored'?'multi':x==='creatures'?'Creature':x[0].toUpperCase()+x.slice(1);return{fx:[`N:xp,${C(m[1])}`,...(m[2]?[`N:xp,${C(m[2])}`]:[])]}}
  if(m=s.match(/^Enchanted land is an? (Plains|Island|Swamp|Mountain|Forest)$/))return{fx:[`N:isw,${{Plains:'W',Island:'U',Swamp:'B',Mountain:'R',Forest:'G'}[m[1]]}`]};
  if(/^You control enchanted (?:creature|permanent|land|artifact|planeswalker)$/i.test(s))return{fx:['N:cta']};  if(m=s.match(/^~ can't (attack or block|attack|block) alone$/i))return{kw:{'attack or block':'JN',attack:'J',block:'N'}[m[1].toLowerCase()]};  if(m=s.match(/^~ can block (any number of creatures|an additional creature each combat|an additional (two|three|four|five|six|seven|eight|nine|ten|ninety-nine) creatures each combat)$/i))return{fx:['N:mb,'+(m[2]?{two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,'ninety-nine':99}[m[2].toLowerCase()]:/any/i.test(m[1])?99:1)]};if(/^All creatures able to block ~ do so$/i.test(s))return{kw:'Y'};if(/^~ must be blocked if able$/i.test(s))return{kw:'k'};if(m=s.match(/^All creatures able to block (?:enchanted|equipped) creature do so$/i))return{fx:['N:A,0,0,Y,']};if(/^(?:enchanted|equipped) creature must be blocked if able$/i.test(s))return{fx:['N:A,0,0,k,']};if(/^(?:enchanted|equipped) creature doesn't untap during its controller's untap step$/i.test(s))return{fx:['N:A,0,0,e,']}; // lure: blockers are moved when blocks are declared (blReq)
  if(/^~ can't be blocked$/.test(s))return{kw:'0'};if(/^~ can't block$/.test(s))return{kw:'j'};if(/^~ can't be countered$/.test(s))return{kw:'U'};if(/^~ can be your commander$/.test(s))return{kw:'!'};if(/^You have no maximum hand size$/.test(s))return{fx:['N:M']};
  if(m=s.match(new RegExp('^(If ~ was kicked, )?(?:~|it) enters(?: tapped(?: and)?)? with '+LNR+' (additional )?'+LKI+' counters? on it(?: (for each .+|if .+|equal to .+))?(?: and with ([a-z ,]+))?$','i'))){k=ln(m[2]);const c=lck(m[4]);if(!k||!c||c==='loy')return null;const ek=m[6]?lkw(m[6]):'';if(ek==null||m[6]&&m[5])return null;let cd=m[1]?'?kik':'';if(m[5]){if(/^if you cast it from your hand/i.test(m[5]))cd='?fh';else if(/^if /i.test(m[5])){if(m[1])return null;const z=lasl(m[5].slice(3));if(!z)return null;cd='?'+z}else{const z=/time it was kicked$/.test(m[5])?'kk':lcount(m[5].replace(/^for each /i,''));/* colors of mana spent: N:e,spentColors counts the payment on entry since request 27 */if(!z||/^equal/.test(m[5]))return null;k=k==='1'?z:z+'*'+k}}const g=CTG.test(c)?c:'qc';return{fx:[`N${cd}:e,${k}${g==='p1'?'':','+g}`,...(ek?[`N${cd}:ek,${ek}`]:[])],kw:/enters tapped/.test(s)?'t':''}}
  if(/^~ is the chosen type in addition to its other types$/i.test(s))return{fx:['N:itc']};
  if(m=s.match(/^Each other creature you control of the chosen type enters with (an|two) additional \+1\/\+1 counters? on it$/i))return{fx:['N:xe,Creature.@,'+(m[1]==='an'?1:2)]};
  if(m=s.match(/^As long as ([^,]+), (each .+ enters with .+)$/i)){const c=lasl(m[1]),r=c&&!/[&>]/.test(c)?lstat0(m[2].replace(/^./,x=>x.toUpperCase()),d):null;return r?.fx?.length===1&&/^N:xe,/.test(r.fx[0])?{fx:[r.fx[0].replace(/^N:/,`N?${c}:`)]}:null}
  s=s.replace(/^Each creature you control that's an? (\w+) or an? (\w+) enters /i,'Each $1 or $2 you control enters ');
  if(m=s.match(/^(?:Each (?:other )?(.+?) you control enters|(?:Other )?(.+?) you control enter) with (an|two|three|a number of) additional ([+-]1\/[+-]1|[a-z]+) counters? on (?:it|them)(?: (for each|equal to) (.+))?$/i)){ // request 288
    q=lnp(m[1]||m[2]);const k=lck(m[4].toLowerCase()),a=m[6]?lcount(m[6].replace(/^~'s (power|toughness)$/,'~ $1')):null,A=m[6]?(/^~'s power$/i.test(m[6])?'op':/^~'s toughness$/i.test(m[6])?'oq':a):ln(m[3]);
    if(!q||q.other||q.who!=='A'||!q.flt||/[!:;,]/.test(q.flt)||!k||!A||/[,;:]/.test(A)||/number/i.test(m[3])!==/^equal/i.test(m[5]||'')||/^(?:t[pmt]|T[pmt]|@|x)/.test(A)||m[6]&&!/number/i.test(m[3])&&!/^an$/i.test(m[3]))return null;
    return{fx:[`N:xe,${q.flt},${A}${k==='p1'?'':','+k}`]}}
  if(m=s.match(/^If one or more (?:(\+1\/\+1) )?counters would be put on (.+? you control), (that many plus one|twice that many) (?:of each of those kinds of |\+1\/\+1 |of those )?counters are put on (?:it|that creature|that permanent|them) instead$/i)){q=lnp(m[2]);return q?{fx:[`N:cm,${q.flt},${/plus/.test(m[3])?1:'x2'}${m[1]?'':',*'}`]}:null}
  if(m=s.match(/^As long as ~ has (\w+|an?) (?:or more )?(\+1\/\+1|[a-z]+)? ?counters? on it, (?:it|~) (?:has (.+?)|gets ([+]\d+)\/([+]\d+)(?: and has (.+?))?)$/i)){const n=m[1]==='no'?null:ln(m[1])||1,c=m[2]?lck(m[2]):null;k=m[3]||m[6]?lkw(m[3]||m[6]):'';if(!n||k==null)return null;return{fx:[`N?${!c?'cs!'+n:c==='p1'?'c1!'+n:CTG.test(c)?`cn!${c}!${n}`:'qc!'+n}:B,${(m[4]||'0').replace('+','')},${(m[5]||'0').replace('+','')},${k}`]}}
  if(m=s.match(/^(?:Each )?(?:other )?(?:creatures?|permanents?) you control with (?:a )?(\+1\/\+1 )?counters? on (?:it|them) (?:has|have) (.+)$/i)){k=lkw(m[2]);return k?{fx:[`N:N,Creature.${m[1]?'p1c':'ctr'},0,0,${k}${/other/i.test(s.slice(0,12))?',o':''}`]}:null}
  /* request 325: "Equipped creature gets +1/+1 and is every creature type" */
  if(m=s.match(/^(Equipped|Enchanted) creature (?:(.+?),? and )?is every creature type$/i)){const r=m[2]?lstat0(m[1]+' creature '+m[2].replace(/, has /,' and has '),d):{fx:[]};return r?.fx&&!r.kw?{fx:[...r.fx,'N:bea,,,,e']}:null}
  if(m=s.match(/^(Equipped|Enchanted) creature (?:(.+?),? and )?loses (flying|defender|trample|haste|vigilance|first strike)$/i)){
    const r=m[2]?lstat0(m[1]+' creature '+m[2],d):{fx:[]},k2=lkw(m[3]);return r?.fx&&!r.kw&&k2?{fx:[...r.fx,'N:alo,'+k2]}:null} // request 230
  if(m=s.match(/^(Other )?(.+?) (?:you control )?(?:gets?|have|has) (.+)$/i)){const G=m[3].match(/^([+−-](?:\d+|X))\/([+−-](?:\d+|X))(?: and (?:have|has) (.+?))?( and can't be blocked)?(?: for each (.+)|, where X is the number of (.+))?$/i),w=(m[1]||'')+m[2];if(G){if(G[6]){if(!/X/.test(G[1]+G[2]))return null;G[4]=G[6].replace(/s\b/,'')}else{if(/X/.test(G[1]+G[2]))return null;G[4]=G[5]}}
    if(/^(equipped|enchanted) creature$/i.test(m[2])){if(G){const c4=G[4]?lcount(G[4]):null;if(G[4]&&!c4)return null;k=G[3]?lkw(G[3].replace(/ and can't .*/,'')):'';if(k==null)return null;if(G[5]!==undefined&&G[4]===G[6]?.replace(/s\b/,''));if(m[3].includes(" and can't be blocked"))k+='0';const XX=x=>x.replace(/X/,'0');let[a,b]=P2(XX(G[1]),XX(G[2]));if(c4){/* "+2/+2 for each …" is twice the number */const T=x=>{const n=+x.replace(/^\D/,'');return n>1?/^[\w.]+$/.test(c4)?c4+'*'+n:null:c4},A4=T(G[1]),B4=T(G[2]);if(!A4||!B4)return null;a=/X/.test(G[1])||a!=='0'&&!G[6]?(G[1][0]==='-'?'-'+A4:A4):a;b=/X/.test(G[2])||b!=='0'&&!G[6]?(G[2][0]==='-'?'-'+B4:B4):b}if(b==='-0')b='0';if(a==='-0')a='0';return{fx:[`N:A,${a},${b},${k},`]}}k=lkw(m[3]);return k?{fx:[`N:A,0,0,${k},`]}:null}
    if(/^~$/.test(m[2])){if(G&&G[4]){/* "for each other …" needs the source left out of the count; "card in your hand" is counted like "cards in your hand"; the amount keeps its size and sign (+2/+0 -> c*2, -1/-1 -> -c) */let c;{const o2=G[4].match(/^other (.+)$/i),g4=o2?o2[1]:G[4];c=lcount(g4)||lcount(g4.replace(/^card in /i,'cards in '));/* "other X": the source is one of them only when its own type line is an X */if(o2&&c){const w=(g4.match(/^([A-Z][a-z]+|creature|artifact|enchantment|land|permanent)s? (?:you control|on the battlefield)$/i)||[])[1];if(!w||!new RegExp('\\b'+w+'\\b','i').test(d.t+(w.toLowerCase()==='permanent'?' Permanent':'')))return null;c+='+-1'}}if(!c||G[3])return null;const[a,b]=P2(G[1],G[2]),A=v=>{if(v==='0')return'0';const n=+v;if(!Number.isInteger(n))return null;return(n<0?'-':'')+c+(Math.abs(n)>1?'*'+Math.abs(n):'')},x=A(a),y=A(b);if(x==null||y==null)return null;return{fx:[`N:B,${x},${y},`]}}k=lkw(m[3]);return k?{kw:k}:null}
    if(!/ you control /.test(s))return null;q=lnp(m[2]);if(!q)return null;const F=!q.flt?'perm':q.flt.split('/').map(x=>x==='Creature'?'':x.replace('Creature.','').replace('.Creature','')).join('/');if(G){let c4='';if(G[4]){/* a count for the whole group (the same for each of them) */c4=/^other /i.test(G[4])||/\b(?:it|its|that)\b/i.test(G[4])?null:lcount(G[4]);if(!c4||q.who==='O'||/[!:;,#@*+]|^(?:t[pmt]|T[pmt]|op|a?\w*\.Attached)$/.test(c4)||/^-/.test(G[1])||G[4]&&!G[6]&&!/^\+[01]$/.test(G[1])||!G[6]&&!/^\+[01]$/.test(G[2])||G[2]==='+X'&&G[1]==='+0')return null}k=G[3]?lkw(G[3]):'';if(k==null)return null;let[a,b]=P2(G[1],G[2]);if(c4){if(a!=='0')a=c4;if(b!=='0')b=c4}return{fx:[`N:N,${F},${a},${b},${k},${m[1]?'o':''}`]}}k=lkw(m[3]);return k?{fx:[`N:N,${F},0,0,${k},${m[1]?'o':''}`]}:null}
  if(m=s.match(/^(\w+) spells and (\w+) spells (you cast|your opponents cast) cost \{(\d)\} (less|more) to cast(?: for each (.+))?$/i)){const A=lnp(m[1]+' card'),B=lnp(m[2]+' card'),k=m[6]?lcount(m[6]):m[4];if(!A||!B||!k||m[6]&&m[4]!=='1'||/[\/!:;]/.test(A.flt+B.flt))return null;return{fx:[`N:c,${A.flt}/${B.flt},${m[5]==='less'?'-':''}${k},${/opp/.test(m[3])?'O':'Y'}`]}}
  if(m=s.match(/^(.+?) spells (you cast|your opponents cast) cost \{1\} (less|more) to cast for each (.+)$/i)){q=lnp(m[1]+' card');k=lcount(m[4]);return q&&k&&!/[\/!:;]/.test(q.flt)?{fx:[`N:c,${q.flt},${m[3]==='less'?'-':''}${k},${/opp/.test(m[2])?'O':'Y'}`]}:null}
  if(m=s.match(/^As ~ enters, you may reveal an? ([A-Z][a-z]+)(?: or ([A-Z][a-z]+))? card from your hand\. If you don't, ~ enters tapped$/))return{fx:['N:t,h/'+m[1]+(m[2]?'/'+m[2]:'')]};
  if(m=s.match(/^(.+?) your opponents control enter(?: the battlefield)? tapped$/i)){q=lnp(m[1]);return q&&!/[!:;]/.test(q.flt)?{fx:[`N:tto,${q.flt}`]}:null}
  if(m=s.match(/^you may cast (?:(.+?) )?spells as though they had flash$/i)){q=lnp((m[1]||'')+' card');return q&&!/[!:;]/.test(q.flt)?{fx:[`N:fls,${q.flt}`]}:null}
  if(m=s.match(/^(.+?) spells (you cast|your opponents cast) cost \{(\d)\} (less|more) to cast$/i)){q=lnp(m[1]+' card');return q?{fx:[`N:c,${q.flt},${m[4]==='less'?'-':''}${m[3]},${/opp/.test(m[2])?'O':'Y'}`]}:null}
  if(m=s.match(/^Spells your opponents cast cost \{(\d)\} more to cast$/i))return{fx:[`N:c,,${m[1]},O`]};
  if(m=s.match(/^~ costs \{([1-9])\} less to cast for each (.+)$/i)){k=lcount(m[2]);return k?{fx:['N:r,'+k+(m[1]==='1'?'':'*'+m[1])]}:null}if(m=s.match(/^~ costs \{X\} less to cast, where X is (.+)$/i)){k=lcount(m[1]);return k?{fx:['N:r,'+k]}:null}
  if(m=s.match(/^(?:Enchanted|Equipped) creature can't (attack or block|attack|block)$/))return{fx:[`N:A,0,0,,${/attack/.test(m[1])?'a':''}${/block/.test(m[1])?'b':''}`]};
  // "Enchanted permanent can't attack, block, or crew Vehicles. Its activated abilities can't be activated unless they're mana abilities": x all abilities, m all but mana abilities, c crewing
  if(m=s.match(/^Enchanted (?:creature|permanent|artifact|planeswalker|land)(?: doesn't untap during its controller's untap step| can't (attack or block|attack, block, or crew Vehicles|attack|block))(?:(?:,? and its|\. Its) activated abilities can't be activated( unless they're mana abilities)?)?$/i)){
    const x=/activated abilities/i.test(s)?m[2]?'m':'x':'',l=m[1]||'';if(!l&&!x)return null;
    return{fx:[`N:A,0,0,${l?'':'e'},${/attack/.test(l)?'a':''}${/block/.test(l)?'b':''}${/crew/.test(l)?'c':''}${x}`]}}
  if(m=s.match(/^Enchanted (?:creature|permanent|artifact|planeswalker|land)'s activated abilities can't be activated( unless they're mana abilities)?$/i))return{fx:['N:A,0,0,,'+(m[1]?'m':'x')]};
  if(m=s.match(/^Activated abilities of (.+?) your opponents control can't be activated( unless they're mana abilities)?$/i)){q=lnp(m[1]);return q&&q.flt&&!/[!:;,]/.test(q.flt)?{fx:[`N:nca,${q.flt},${m[2]?',n':''}`]}:null}
  // "If a creature an opponent controls would die, exile it instead" and its relatives
  if(m=s.match(/^If (a|another) (nontoken )?(?:([A-Z][a-z]+) you control|(creature)(?: (an opponent|you) controls?)?|(permanent)) would (?:die|be put into a graveyard), exile it instead$/)){
    const w=m[6]?'P':m[3]||m[5]==='you'?'Y':m[5]?'':'A';if(m[6]?!/put into/.test(s):/put into/.test(s)||w==='A'&&m[1]!=='another')return null;
    const F=[m[2]?'nontoken':'',m[3]||''].filter(Boolean).join('.');return{fx:[`N:dxc,${F}${w?',,'+w:''}`]}}
  if(/^If a creature dealt damage by (?:~|enchanted creature|equipped creature) this turn would die, exile it instead$/i.test(s))return{fx:['N:dxb']};
  return null}
// "target creature that player controls" and "… defending player controls": the effects of that trigger get the filter defp,
// so in a game with several opponents only that player's permanents are legal. A trigger that also targets anything else stays as it is.
const SCOPES=[[/attacks and isn't blocked/,/^ubk$/],[/becomes? blocked/,/^bl$/],[/\battacks?\b/,/^(?:xk|k2?|kA|kE|k[pq]?[YO]?w?)$/],[/\bdeals? (?:combat |noncombat )?damage to\b/,/^(?:xhp?|Hc|H|h|dpS|HO|hp?Y|dn)$/],[/becomes the target of\b/,/^z(?:sa?|ia?|t[as])$/]];
const SCOPED={K:4,S:2,t:1,gd:1,p:4,cp:1};
function scopeTargets(text,fx){
  const groups=new Map();
  // an ability given to the creature itself or to the attached creature counts too, one given to a token doesn't
  // the modes of "choose one —" belong to the trigger above them
  const lines=text.replace(/(?:\\n|\n)•/g,' ').split(/\\n|\n/),given=lines.filter(l=>!/\btoken/.test(l)).flatMap(l=>[...l.matchAll(/\bhas "(When[^"]+)"/g)].map(m=>m[1]));
  for(const line of [...lines,...given]){
    // a comma inside a name is followed by a capital letter
    const m=line.replace(/^[^"]{0,40} — /,'').match(/^When(?:ever)? ((?:[^,]|, (?=[A-Z]))+), (.*)$/);
    const scope=m&&SCOPES.find(s=>s[0].test(m[1]));
    if(scope)groups.set(scope,(groups.get(scope)||'')+' '+m[2].replace(/\([^)]*\)|"[^"]*"/g,''));
  }
  for(const[scope,body]of groups){
    const all=(body.match(/\btarget\b/g)||[]).length,own=(body.match(/\btarget [^.;]*?\b(?:that|defending) player controls\b/g)||[]).length;
    if(!own||own!==all)continue;
    fx=fx.map(f=>{
      const j=f.indexOf(':'),bang=f.slice(j+1).match(/^!*/)[0],a=f.slice(j+1+bang.length).split(','),at=SCOPED[a[0]];
      if(at==null||!scope[1].test(f.slice(0,j).split(/[=?~]/)[0]))return f;
      if(a[0]==='p'&&a[3]==='S'||a[0]==='cp'&&a[1]==='S')return f;
      while(a.length<=at+1)a.push('');
      if(/defp/.test(a[at+1]))return f;
      a[at+1]=a[at+1].split('/').map(x=>!x||x==='opp'?'defp':x.replace(/\.opp\b/,'')+'.defp').join('/');
      return f.slice(0,j+1)+bang+a.join(',');
    });
  }
  return fx;
}
// Restrictions the text states and the single patterns leave out. Derived here from the card's text for every card, so that
// the database, the hand-written rules and cards learned in the browser agree. The input is the finished list of effects.
const ENCHANT_WORD={creature:'Creature',land:'Land',artifact:'Artifact',enchantment:'Enchantment',planeswalker:'Planeswalker',permanent:'perm',
  legendary:'Legendary',basic:'Basic',snow:'Snow',tapped:'tapped',modified:'mod',white:'White',blue:'Blue',black:'Black',red:'Red',green:'Green'};
// "creature you control", "red or green creature", "creature with power 3 or less" as [filter, side]; null when a word is unknown
function enchantScope(phrase){
  let s=phrase.trim().replace(/[.’']$/,''),side='';
  s=s.replace(/ (you control|an opponent controls|you don't control)$/,(w,who)=>{side=who==='you control'?'Y':'O';return''});
  if(/^(creature|land)$/.test(s))return['',side];
  if(s==='player')return['',''];
  if(s==='opponent')return['','O'];
  let tail='';
  s=s.replace(/ without flying$/,()=>{tail='.nofly';return''})
    .replace(/ with power (\d+) or less$/,(w,n)=>{tail='.pl'+(+n+1);return''})
    .replace(/ with mana value (\d+) or less$/,(w,n)=>{tail='.lt'+(+n+1);return''})
    .replace(/ with another Aura attached to it$/,()=>{tail='.enchanted';return''});
  const word=w=>/^non-?/i.test(w)&&w!=='noncommander'?(x=>x&&'non'+(x==='perm'?'':x))(word(w.replace(/^non-?/i,''))):
    w==='noncommander'?'nocmd':ENCHANT_WORD[w]||(/^[A-Z][a-z]+$/.test(w)?w:null);
  const parts=s.split(/, or |, | or /).map(x=>x.split(' ').map(word));
  if(parts.some(x=>x.some(y=>!y)))return null;
  // "red or green creature": the noun at the end belongs to every colour before it
  const last=parts.at(-1);
  if(last.length>1)for(const x of parts.slice(0,-1))if(x.length===1&&/^(White|Blue|Black|Red|Green)$/.test(x[0]))x.push(...last.slice(1));
  return[parts.map(x=>x.reverse().join('.')+tail).join('/'),side];
}
// Fear is not intimidate (artifact and black creatures block it), shroud is hexproof that also stops the controller (X9).
const FEAR=/(?:^|[\n,;“"] ?|\bha(?:s|ve) |\bgains? |\band )fear\b/im,NOTARGET=/\bshroud\b|\bcan't be the target of spells or abilities(?! (?:your opponents|an opponent))/i;
function textKeywords(text,kw){
  const t=text.replace(/\([^)]*\)/g,'').replace(/\\n/g,'\n');
  if(kw.includes('i')&&FEAR.test(t)&&!/\bintimidate\b/i.test(t))kw=kw.replace('i','8');
  if(kw.includes('X')&&!kw.includes('9')&&NOTARGET.test(t)&&!/\bhexproof\b/i.test(t))kw+='9';
  // swampwalk stands for every landwalk in parts of the data
  if(kw.includes('s')&&!/\bswampwalk\b/i.test(t)){const w=[...new Set([...t.matchAll(/\b(island|mountain|forest|plains)walk\b/gi)].map(m=>LANDWALK[m[1].toLowerCase()]))];if(w.length===1)kw=kw.replace('s',w[0])}
  return kw;
}
const LANDWALK={island:'w',mountain:'Q',forest:'K',plains:'P'};
const KEYWORDS_AT={p:3,b:3,B:3,A:3,N:4,wt:4};
// who a player target is: position of T in each operation
const PLAYER_AT={L:2,E:3,Q:2,I:2,D:2,H:2,O:3,xp:2,apc:3,lookHand:1,shuffleGY:1,spm:3,ncO:1};
function textScopes(text,fx){
  const full=text.replace(/\\n/g,'\n'),plain=full.replace(/\([^)]*\)/g,'');
  const edit=(test,change)=>{fx=fx.map(f=>{
    const m=f.match(/^([^:]*):(!*)(.*)$/);if(!m)return f;
    const a=m[3].split(',');
    if(!test(m[1],a))return f;
    const r=change(m[1],a);
    if(!r)return f;
    if(r.head!=null)return r.head+f.slice(m[1].length);
    while(r.a.length>1&&!r.a.at(-1))r.a.pop();
    return m[1]+':'+m[2]+r.a.join(',');
  })};
  const put=(a,n,v)=>{const r=[...a];while(r.length<=n)r.push('');r[n]=v;return{a:r}};
  // keywords that only look alike
  edit((h,a)=>KEYWORDS_AT[a[0]]&&a[KEYWORDS_AT[a[0]]],(h,a)=>{const n=KEYWORDS_AT[a[0]],k=textKeywords(text,a[n]);return k===a[n]?null:put(a,n,k)});
  // "target opponent" is never the player themselves
  if(/\btarget opponent\b/i.test(plain)&&!/\btarget player\b/i.test(plain)){
    edit((h,a)=>PLAYER_AT[a[0]]&&a[PLAYER_AT[a[0]]]==='T',(h,a)=>put(a,PLAYER_AT[a[0]],'To'));
    edit((h,a)=>h!=='N'&&a[0]==='K'&&/^f?p?f?$/.test(a[1])&&a[1].includes('f'),(h,a)=>put(a,1,a[1].replace('f','F')));
  }
  // "whenever ~ deals damage to an opponent" is any damage, not only combat damage
  if(!/combat damage to/.test(plain)){
    const d=plain.match(/(?:^|[\n"“])When(?:ever)? (?!an? |another |one |two |equipped |enchanted )[^.\n"]*?\bdeals damage to (a player|an opponent)\b/i);
    if(d)edit(h=>/^h(?=[?~]|$)/.test(h),h=>({head:'dpS'+(d[1]==='a player'?h.slice(1):h[1]==='?'?'?xo&'+h.slice(2):'?xo'+h.slice(1))}));
  }
  // "… deals combat damage to a player, that player discards a card": the damaged player, not a chosen one
  if(/\bdamage to (?:a player|an opponent)\b[^.\n]*,[^.\n]*\bthat player (?:mills?|sacrifices?|discards?)\b/.test(plain)&&!/\btarget (?:player|opponent)/i.test(plain))
    edit((h,a)=>/^(?:h|dpS|xh|Hc=[^:?~]*)(?=[?~]|$)/.test(h)&&PLAYER_AT[a[0]]&&/^To?$/.test(a[PLAYER_AT[a[0]]]),(h,a)=>put(a,PLAYER_AT[a[0]],'X'));
  // "… combat damage to a player or planeswalker / or battle": the same trigger again under its own key (hW / hB, hwp= / hwb=, xhW / xhB), also inside a granted ability
  const also=[...plain.matchAll(/\bcombat damage to (?:a player|an opponent)\b( or (?:a )?(planeswalker|battle)\b)?/gi)];
  if(also.length&&also.every(m=>m[2]&&m[2].toLowerCase()===also[0][2].toLowerCase())){
    const w=also[0][2].toLowerCase()==='planeswalker',K=w?{h:'hW',xh:'xhW','Hc=':'hwp='}:{h:'hB',xh:'xhB','Hc=':'hwb='},out=[];
    for(const f of fx){
      const m=f.match(/^(h|xh|Hc=)(?=[?~:]|(?<==))(.*)$/s),g=m?K[m[1]]+m[2]:/^[^:]*:!*(?:gxt|gt),/.test(f)?f.replace(/^([^:]*:!*(?:gxt|gt),[^,]*,)h(?=[?~:])/,(x,b)=>b+K.h):/^[^:]*:!*bku,[^,]*,[^,]*,/.test(f)?f.replace(/^([^:]*:!*bku,[^,]*,[^,]*,)(.*)$/,(x,b,L)=>b+L.split('^').flatMap(r=>/^h(?=[?~:])/.test(r)&&!L.includes(K.h+r.slice(1))?[r,K.h+r.slice(1)]:[r]).join('^')):f;
      if(/^[^:]*:!*bku,/.test(f)){out.push(g);continue}out.push(f);if(g!==f&&!fx.includes(g))out.push(g);
    }
    // rows of one trigger stay together
    const added=f=>/^(?:hW|hB|hwp|hwb|xhW|xhB)(?=[=?~:])/.test(f)&&!fx.includes(f);
    fx=[...out.filter(f=>!added(f)),...out.filter(added)];
  }
  // "you may mill" and "you may return … to its owner's hand" can be declined (a "do it or not" without cost)
  const may=(verb,own)=>new RegExp(`\\byou may ${verb}`,'i').test(plain)&&![...plain.matchAll(new RegExp(`(\\byou may )?\\b${verb}`,'gi'))].some(m=>!m[1])&&!new RegExp(`\\byou may ${verb}[^.\\n]*\\. If you do\\b`,'i').test(plain)&&edit(own,h=>({head:h+'~|'}));
  may('mill (?!and\\b)',(h,a)=>a[0]==='I'&&a[2]==='Y'&&!h.includes('~')&&!/^[aNgqL]/.test(h));
  may("return [^.\\n]*?you control to its owner's hand",(h,a)=>a[0]==='k'&&a[2]!=='!'&&!h.includes('~')&&!/^[Ngq]/.test(h));
  // the draw step has its own triggers
  if(/\bbeginning of [^.,]* draw step\b/i.test(plain)&&!/\bbeginning of [^.,]* upkeep\b/i.test(plain))
    edit(h=>/^x?u[AO]?(?=[=?~]|$)/.test(h),h=>({head:h.replace('u','dr')}));
  // the database had it as an upkeep trigger and the text reader added its own
  fx=fx.filter((f,k)=>!/^x?dr[AO]?[=?~:]/.test(f)||fx.indexOf(f)===k);
  // what an Aura can enchant: N:K,KIND,CLASS,,,FILTER,SIDE
  const e=plain.match(/(?:^|\n)Enchant ([^\n]+)/),scope=e&&enchantScope(e[1]);
  if(scope)edit((h,a)=>h==='N'&&a[0]==='K'&&'+-lLP'.includes(a[1]||' '),(h,a)=>({a:['K',a[1],a[2]||'','','',scope[0],scope[1]]}));
  // "This effect doesn't remove this Aura" / "… doesn't remove Auras"
  const stays=plain.match(/This effect doesn't remove (Auras(?: and Equipment (you control))?)?/);
  if(stays)edit((h,a)=>h==='N'&&a[0]==='xp',(h,a)=>put(a,2,stays[2]?'mine':stays[1]?'auras':'self'));
  // keyword abilities that only work as a sorcery say so in their reminder text only
  {const srs=h=>/[?&]srs\b/.test(h)?h:/\?/.test(h)?h.replace('?','?srs&'):h+'?srs',line=k=>new RegExp('(?:^|\\n|, )'+k+'(?: |—)','i').test(plain);
    const L=[['enc|crf|stn',/^[ag]/,()=>true],['P',/^g/,()=>line('scavenge')],['qc',/^a[^T]*$/,()=>line('level up')],['sdl',/^a/,()=>true],['U',/^y./,()=>line('transmute')]];
    for(const [op,head,has] of L)if(has())edit((h,a)=>op.split('|').includes(a[0])&&head.test(h),h=>({head:srs(h)}));
    if(line('outlast'))edit((h,a)=>/^a[^|]*\|T$/.test(h)&&a[0]==='P'&&a[1]==='1'&&a[2]==='S',h=>({head:srs(h)}));
    // reconfigure: equip, and the way back; while attached it isn't a creature
    if(line('reconfigure')&&!fx.includes('N:rcf')){const q=fx.find(f=>/^q[^:]*:at/.test(f));if(q)fx=[...fx,'N:rcf','a'+q.slice(1,q.indexOf('|'))+'|?srs&att:una']}
    // "you may activate equip / loyalty abilities any time you could cast an instant"
    const add=f=>{if(!fx.includes(f))fx=[...fx,f]};let m;
    if(m=plain.match(/(?:^|\n)(During your turn, y|Y)ou may activate equip abilities any time you could cast an instant/))add(m[1]==='Y'?'N:ist,q':'N?my:ist,q');
    if(/(?:^|\n)You may activate loyalty abilities of (?!planeswalkers)[^"\n]* on any player's turn any time you could cast an instant/.test(plain))add('N:ist,L,S');
    if(/(?:^|\n)As long as [^"\n]* entered this turn, you may activate (?:her|his|its|their) loyalty abilities any time you could cast an instant/.test(plain))add('N?entn:ist,L,S')}
  // "whenever you sacrifice another permanent": the card's own sacrifice doesn't count
  if(/^(?:[^"—\n]* — )?When(?:ever)? [^,\n]*\bsacrifices? (?:another|one or more other)\b/m.test(plain))
    edit(h=>/^XA?(?=[=?~]|$)/.test(h)&&!/\?(?:[^~]*&)?oth/.test(h),h=>({head:h.replace(/^(XA?(?:=[^?~]*)?)(\??)/,(w,x,q)=>x+'?oth'+(q?'&':''))}));
  // "target card from an opponent's graveyard", "target artifact card from a graveyard"
  const g=[...plain.matchAll(/\b(up to one )?target ((?:[a-z-]+ )?)card from (a|an opponent's) graveyard/gi)];
  if(g.length){
    const own=new Set(g.map(m=>(m[1]||'')+m[2].trim()+'|'+m[3])),kind=ENCHANT_WORD[g[0][2].trim()];
    if(own.size===1&&(kind||!g[0][2]))edit((h,a)=>a[0]==='G'&&a[1]==='1'&&a.length<3,(h,a)=>({a:['G','1',kind||'',g[0][3]==='a'?'':'O',g[0][1]?'u':'']}));
  }
  // "target creature an opponent controls can't block"
  if(/\btarget creatures? (?:an opponent controls|you don't control) can't block/.test(plain)&&!/\btarget creatures? can't block/.test(plain))
    edit((h,a)=>a[0]==='nbl'&&!a[2],(h,a)=>put(a,3,'O'));
  // "a counter on target creature" allows any creature (A), "… an opponent controls" only theirs (O), "… you control" only your own (read with the reminder text of mentor or support)
  const c=[...full.matchAll(/\bcounters? (?:on|among) [^.,;:\n]*?\btarget ((?:[^.,;\n)]|, (?=or |[A-Z]))*)/g)].map(m=>m[1]);
  if(c.length&&!c.some(x=>/\byou control\b/.test(x))){
    const side=c.every(x=>/\b(?:you don't control|an opponent controls)\b/.test(x))?'O':'A';
    edit((h,a)=>a[0]==='P'&&a[2]==='T'&&a[1][0]!=='-',(h,a)=>put(a,6,side));
    edit((h,a)=>a[0]==='ct'&&a[3]==='T',(h,a)=>put(a,5,side));
  }
  return fx;
}
const textRules=(text,fx)=>textScopes(text,scopeTargets(text,fx));
// translate a card from Scryfall into a database line
function learnLine(j,f){const t=f.type_line||j.type_line||'',T=t.replace(/—/g,'').replace(/\s+/g,' ').trim(),cost=lcost(f.mana_cost||''),pt=f.loyalty||(f.power!=null?f.power+'/'+f.toughness:''),r=learn({n:f.name,cost,t:T,pt,o:f.oracle_text||''});
  return{l:[f.name,cost,T,pt,(j.color_identity||[]).join(''),textKeywords(f.oracle_text||'',r.kw),r.mana,textRules(f.oracle_text||'',r.fx).join(';'),'',r.un.length||''].join('\t'),un:r.un}}
