// conditions of individual cards
// "only once each turn" is remembered on the permanent: o1 for its first such ability, o1!2 for the second, …
// o1!f: "for the first time each turn", which an effect may let trigger an additional time
const onceKey=n=>n?'oc'+n:'oc';
// >#COND: decided once per resolution, so "E1 if C. Otherwise, E2" and an effect with several parts don't look again after the first one happened (request 217)
function condKept(c,p,s,it){
  return c.slice(1).split('&').every(part=>{
    const m=part.match(/^(\^?)#(.+)$/);if(!m)return cond(part,p,s,it);
    const kept=cxo(it).kept??={},key=p.i+' '+m[2];
    kept[key]??=cond(m[2],p,s,it)?1:0;return !!kept[key]!==!!m[1];
  });
}
function cond(c,p,s,it){
  if(c[0]==='>')c=c.slice(1);
  if(/^\^?#/.test(c)){const no=c[0]==='^',k=c.slice(no?2:1),v=cxo(it).kept?.[p.i+' '+k]??cond(k,p,s,it);return !!v!==no}
  if(c.includes('&'))return c.split('&').every(x=>cond(x,p,s,it));if(c.startsWith('^roll!')&&(cxo(it).roll??it?.roll)==null)return false;/* "otherwise" needs a roll */if(c[0]==='^')return!cond(c.slice(1),p,s,it);const more=(f)=>{const d=G.players[it?.def??it?.xc??-1];return!!d&&alive().every(q=>q===d||f(d)>f(q))};
  const a=c.split('!');switch(a[0]){
    case'wst':return !!it?.subj&&(a[1]==='Creature'?/\bCreature\b/.test(it.subj.t):isT(it.subj,a[1])); // what died or left had this type (as it last was on the battlefield)
    case'enp':{const me=byId(s?.id)||s;return me?.atp!=null&&me.atp===(it?.xc??p.i)} // the player of this event is the one ~ enchants
    case'epc':{const q=G.players[it?.xc??-1];return!!q&&q.bf.filter(i=>fit(i,a[1],q)).length>=+(a[2]||1)} // epc!FILTER!N: that player controls N or more
    case'slf':{const i=byId(s?.id);return!!i&&fit(i,a[1],p)} // this permanent fits a filter
    case'esc':return!!it?.esc; // it was cast for its escape cost
    case'ftd':return!!it?.ftd; // this spell was foretold
    case'cfg':return it?.from==='gy'||it?.fz==='gy'; // this spell was cast from a graveyard
    case'newc':return !!(s&&byId(s.id))?.sick; // it came under your control this turn
    case'hfb':return p.hfb===G.turns; // a permanent was put into your hand from the battlefield this turn
    case'evfd':{const q=eventPlayer(it||{});return !!q&&foes(q).some(x=>x.dmgd>0)} // an opponent of that player was dealt damage this turn
    case'tgp1':{const i=byId(cxo(it).tg?.id);return !!i&&(i.p1||0)>=+a[1]} // the target has N or more +1/+1 counters now
    case'left':return !!cxo(it).leftSource; // this permanent was destroyed or sacrificed by the ability
    case'nle':return (num(a[1],p,it||s)??0)<=(num(a[2],p,it||s)??0); // nle!A!B: A is B or less
    case'ztg':{const T=(cxo(it).tg?.t||'').split(' ');return a[1].split('/').some(t=>T.includes(t))} // the target had this type
    case'fnd':return searchedCards(cxo(it),a[1],p).length>=+(a[2]||1); // fnd!FILTER!N: N of the cards found by the search fit
    case'nmt':return (cxo(it).nmh||0)>0; // a card with the chosen name was found
    case'nolib':return!p.lib.length; // your library has no cards in it
    case'chp':{const q=chosenPlayer(s);return !!q&&q.i===(it?.xc??G.active)} // the player of the event is the one chosen as it entered
    case'chs':return !!s&&(byId(s.id)||s).anchor===a[1]; // the anchor word chosen as it entered
    case'omore':return foes(p).some(q=>countOf(q,a[1])>=countOf(p,a[1])+ +(a[2]||1)); // an opponent controls more of these than you (at least N more)
    // request 212: num!AMOUNT!N an amount is N or more; foe!FILTER!N one opponent controls N or more; ocast / odrew!N one opponent cast / drew N this turn
    case'enu':return(p.enu?.t===G.turns?p.enu.n:0)>=(+a[1]||1); // energy paid this turn
    case'num':return(num(a.slice(1,-1).join('!').replace(/\both\b/,()=>'no'+(s?.id??-1)),p,s)||0)>=+a.at(-1);
    case'foe':return foes(p).some(q=>q.bf.filter(i=>fit(i,a[1],q)).length>=+(a[2]||1));
    case'foeNo':return foes(p).some(q=>!q.bf.some(i=>fit(i,a[1],q)));
    case'ocst':return foes(p).some(q=>castSoFar(q,a[1])>0); // an opponent cast a spell that fits this turn
    case'ocast':return foes(p).some(q=>(q.sp||0)>=+a[1]);
    case'odrew':return foes(p).some(q=>(q.dw||0)>=+a[1]);
    // request 217: top!FILTER!K you control the one with the greatest K (p power, q toughness, m mana value) on the battlefield, or one tied for it
    case'top':{const v=i=>a[2]==='m'?card(i).cmc:a[2]==='q'?tou(i):pow(i),L=all().filter(i=>fit(i,a[1],G.players[i.c])&&(a[2]==='m'||card(i).cr));
      return L.length>0&&L.some(i=>(a[3]==='h'?i.id===byId(s?.id)?.at:i.c===p.i)&&v(i)===Math.max(...L.map(v)))}
    case'xrl':case'xrn':case'xra':{const L=cxo(it).xrc||[];return L.length>0&&(a[0]==='xra'||L.some(x=>!!card(x).land===(a[0]==='xrl')))} // the card xr moved was a land, wasn't one, or there was one
    case'evn':{const v=num(a.slice(1,-1).join('!'),p,/^(?:xw[.TMP]|knS$)/.test(a[1])?s:it||s);return v!=null&&v>=+a.at(-1)} // an amount of "that player" is N or more
    case'evmon':return G.mon!=null&&G.mon===eventPlayer(it||{})?.i; // that player is the monarch
    case'defmon':return G.mon!=null&&G.mon===defender(it||{})?.i; // the defending player is the monarch
    case'evact':return G.active===eventPlayer(it||{})?.i;
    case'evcmd':return !!eventPlayer(it||{})?.bf.some(i=>i.cmd);
    case'plost':return G.players.some(q=>(q.lost||0)>=+a[1]); // a player lost N or more life this turn
    case'olost':return foes(p).some(q=>(q.lost||0)>=+a[1]);
    case'omon':return G.mon!=null&&G.mon!==p.i&&!G.players[G.mon]?.dead;
    case'dmx':{const x=(G.cb?.atks||[]).find(x=>x.id===s?.id),d=G.players[x?.def??it?.def];return !!d&&d.i!==p.i&&x?.pw==null&&!foes(p).some(q=>q.life>d.life)} // it attacks a player, and no opponent has more life than that player
    case'olifeless':return foes(p).some(q=>q.life<p.life); // you have more life than an opponent
    case'olf':return foes(p).some(q=>q.life<=+a[1]); // an opponent has N or less life
    case'nhd':return alive().some(q=>!q.hand.length); // a player has no cards in hand
    case'ocl':return foes(p).some(q=>countOf(q,a[1])>=+(a[2]||1)); // an opponent controls N or more of these
    case'dfmc':{const x=(G.cb?.atks||[]).find(x=>x.id===s?.id),d=x&&G.players[x.def];return !!d&&alive().every(q=>countOf(q,a[1])<=countOf(d,a[1]))} // the defending player controls the most of these or is tied for it
    case'eachlife':return alive().every(q=>q.life<=+a[1]);
    case'anylife':return alive().some(q=>q.life<=+a[1]); // a player has N or less life
    case'endY':return G.active===p.i&&G.step==='end';
    case'nomon':return G.mon==null; // there is no monarch
    case'emvgt':return (it?.subj?.mv??0)>(num(a.slice(1).join('!'),p,s)||0); // the mana value of the spell of this event is greater than …
    case'crime':return p.crT===G.turns; // you committed a crime this turn
    case'fpl':return p.i===G.start; // you were the starting player
    case'night':return G.dn==='night';
    case'ttou':return p.bf.filter(i=>card(i).cr).reduce((n,i)=>n+Math.max(0,tou(i)),0)>=+a[1]; // total toughness
    case'nfd':return!it?.fd; // not the first card of that player's draw step
    case'firstCombat':return!(G.cbn?.t===G.turns&&G.cbn.n>1); // the first combat phase of the turn
    case'olife':return foes(p).some(q=>q.life>p.life);
    case'ohand':return foes(p).some(q=>q.hand.length>=p.hand.length+(+a[1]||1));
    case'xmore':{const q=G.players[it?.xc??-1];return !!q&&!q.dead&&countOf(q,a[1])>countOf(p,a[1])} // that player controls more than you
    case'sameLand':case'sameN':{ // N or more lands (permanents that fit a[2]) with the same name
      const n={};
      return p.bf.some(i=>(a[0]==='sameN'?i.vr!=='fd'&&fit(i,a[2],p):card(i).land)&&(n[card(i).n]=(n[card(i).n]||0)+1)>=+a[1]);
    }
    case'fst':return castSoFar(p,a[1])===(+a[2]||1)-1; // request 239: the next such spell is the Nth you cast this turn
    // request 244: the creature of the event has greater power than every other creature; it shares no name with another creature you control or a creature card in your graveyard
    case'gpw':{const u=it?.subj,i=u&&byId(u.id),w=i?pow(i):u?.p;return w!=null&&all().every(x=>x.id===u.id||!card(x).cr||pow(x)<w)}
    case'unq':{const u=it?.subj,i=u&&byId(u.id),n=i?i.vr==='fd'?null:card(i).n:u?.n;return !!u&&(!n||!p.bf.some(x=>x.id!==u.id&&card(x).cr&&x.vr!=='fd'&&card(x).n===n)&&!p.gy.some(x=>x.id!==u.id&&card(x).cr&&card(x).n===n))}
    case'abk':return it?.act?.kind.includes(a[1]); // xa: the activated ability is a loyalty ability (abk!L)
    case'loyT':return p.loyT===G.turns; // you activated a loyalty ability this turn
    case'surge':return !!(it?.surge??s?.surge);
    case'heq':return !!it?.subj?.eq?.length; // the creature of the event was equipped
    case'csf':return castSoFar(p,a[1])>=+(a[2]||1); // csf!FILTER!N: you cast N or more such spells this turn
    case'xtn':return !!G.xt; // it is an extra turn
    case'anyb':return all().filter(i=>fit(i,a[1],p)&&!(a[3]==='o'&&i.id===s?.id)).length>=+(a[2]||1); // on the battlefield, whoever controls it
    case'rng':return(p.ring||0)>=+(a[1]||1); // the Ring has tempted you N or more times (up to four)
    case'rgb':return !!(byId(s?.id)||s)?.ring; // it is your Ring-bearer
    case'cse':return allC(byId(s.id)||s)%2===0; // an even number of counters on it
    case'exn':return G.players.reduce((n,q)=>n+q.ex.length,0)>=+a[1]; // cards in exile
    case'pwr':{const i=s&&(byId(s.id)||s);return !!i&&pow(i)>=+a[1]} // its own power is N or more
    case'stgOnly':return !!it?.tgs?.length&&it.tgs.every(id=>id===s?.id); // the spell targets only ~
    case'party':return partySize(p)>=4; // a full party
    case'odm':return foes(p).some(q=>(q.dmgd||0)>=+a[1]); // an opponent was dealt N or more damage this turn
    case'died':return(a[2]?(G.dd||[]).filter(c=>costHit(c,a[2],p)).length:G.died||0)>=+a[1]; // N or more creatures (that fit) died this turn
    case'hini':return G.ini===p.i;case'mxs':return p.spd>=4;
    case'dgn':return (Array.isArray(p.dgc)?p.dgc.length:p.dgc||0)>=+(a[1]||1); // completed dungeons
    case'crs':{ // the creature spell of this event is your Nth this turn; fixed when it was cast
      const n=it?.cspn??((p.sp||0)-(p.spn||0));if(it)it.cspn=n;
      return n===+a[1]}
    case'flip':case'clash':{const w=cxo(it).won;return w===undefined||w===1} // decided by flipBefore (chance.js)
    case'won':return(it?.clw??cxo(it).won)===1; // the coin flip or clash of this ability (chance.js)
    case'lost':return(it?.clw??cxo(it).won)===0;
    case'roll':{const v=cxo(it).roll??it?.roll;return v!=null&&v>=+(a[1]||-99)&&v<=+(a[2]||999)} // the die result is in this row (chance.js)
    case'fwn':return(cxo(it).fw||0)>=+(a[1]||1);
    case'untapped':return!!s&&!(byId(s.id)||s).tap;
    case'spent':return ((it?.spent??s?.spent)?.colors[a[1]]||0)>=+(a[2]||1);
    case'mayh':return !!s&&s.gz==='hand'+G.turns; // it was discarded this turn (Mayhem)
    case'inGY':return!!s&&G.players[s.o]?.gy.some(i=>i.id===s.id);
    case'attackedWith':return p.atkd?.t===G.turns&&p.atkd.L.length>=+a[1];
    case'zone':return a[1].split('/').includes(it?.fz||it?.from); // the zone a card came from
    case'spentFrom':return ((it?.spent??G.stack.find(x=>it?.sid!=null&&x.id===it.sid)?.spent??s?.spent)?.sources||[]).reduce((n,x)=>n+(x.type.split(' ').includes(a[1])?x.n:0),0)>=+(a[2]||1);
    case'xy':return it?.xc===p.i;case'ctl':return p.bf.filter(i=>(a[3]!=='o'||i.id!==s?.id)&&(a[1]==='namedSelf'?!!s&&i.vr!=='fd'&&card(i).n===card(s).n:fit(i,a[1],p))).length>=+a[2];case'gl':return(p.gained||0)>=+(a[1]||1);case'lvl':{const n=(byId(s?.id)||s)?.qc||0;return n>=+a[1]&&(a[2]==null||n<=+a[2])}case'pkt':return(G.cb?.atks||[]).map(x=>byId(x.id)).filter(i=>i&&i.c===p.i).reduce((n,i)=>n+pow(i),0)>=+a[1];case'oth':return!!it?.subj&&it.subj.id!==s?.id;case'dth':{const d=G.players[it?.def??-1];return!!d&&alive().every(q=>d.life>=q.life)}case'dw':return(p.dw||0)>=+a[1];case'h0':return!p.hand.length;case'oh0':return foes(p).some(q=>!q.hand.length);case'olf':return foes(p).some(q=>q.life<=+a[1]);case'ngy':return!p.gy.length;case'atd':return!!s&&s.atk===G.turns;case'spc':return(p.sp||0)>=+a[1];case'hst':{const h=s?.at!=null&&byId(s.at);return!!h&&fit(h,a[1],a[1]==='mine'||a[1]==='opp'?p:G.players[h.c])}case'ench':return!!s&&atts(s).some(x=>card(x).t.includes('Aura'));case'iab':return!!s&&!!G.cb&&(G.cb.atks.some(x=>x.id===s.id)||Object.values(G.cb.bl).some(L=>L.includes(s.id)));case'mcc':{const n={};for(const i of all())for(const k of new Set(card(i).col||''))n[k]=(n[k]||0)+1;const v=n[a[1]]||0;return v>0&&Object.values(n).every(x=>x<=v)}case'spn':return(p.spn||0)>=+a[1];case'hmo':return p.hand.length>=+a[1];case'eqp':return!!s&&atts(s).some(x=>card(x).t.includes('Equipment'));case'enq':return!!s&&atts(s).some(x=>/Aura|Equipment/.test(card(x).t));case'mns':return!!s?.mons;case'opz':return foes(p).some(q=>(marks(q).poison||0)>=+a[1]);case'tpw':return p.bf.filter(i=>card(i).cr).reduce((n,i)=>n+Math.max(0,pow(i)),0)>=+a[1];case'icm':return!!s?.cmd;case'ah0':return alive().some(q=>!q.hand.length);case'bfa':return all().some(i=>fit(i,a[1],G.players[i.c]));case'sdl':return(byId(s?.id)||s)?.sad===G.turns;case'xo':return it?.xc!=null&&it.xc!==p.i;case'octl':return foes(p).some(q=>q.bf.some(i=>fit(i,a[1],q)));case'na':return(G.cb?.atks?.length||0)>=+a[1];
    case'evo':{const u=it?.subj;return!!u&&(u.p>pow(s)||u.q>tou(s))}case'o1':{const k=onceKey(a[1]),b=byId(s.id);if(s[k]===G.turns)return false;if(b)b[k]=G.turns;s[k]=G.turns;return true}
    case'mor':{const n=q=>a[1]==='life'?q.life:q.bf.filter(i=>fit(i,a[1],q)).length,k=n(p);return foes(p).some(q=>n(q)>k)}case'lt':return foes(p).some(q=>lands(q)>lands(p));case'nl':return!p.lost;case'mon':return G.mon===p.i;case'icb':return!!G.cb||/ombat|declare/.test(G.step||'')&&!/Main/.test(G.step);case'dmon':return G.mon!=null&&G.mon===it?.def;case'ato':return it?.xc!==p.i; /* the attacker is an opponent */case'dmo':{const d=G.players[it?.def??-1];return!!d&&foes(p).some(q=>q!==d&&q.life<d.life)}case'nmon':return G.mon!==p.i;
    case'gy7':return p.gy.length>=7;case'ngy7':return p.gy.length<7;case'l47':return p.life>=47;case'lfe':return p.life>=+a[1];case'ogy':return foes(p).some(q=>q.gy.length>=+a[1]);case'ml':return(cxo(it).ml||[]).map(id=>where(id)?.c).filter(i=>i&&fit(i,a[1],p)).length>=+(a[2]||1);case'gone':return!!cxo(it).gone?.length;/* something was exiled or destroyed this way */case'did':return!!cxo(it).did;case'dz':return(cxo(it).dc||[]).some(d=>d.t.includes(a[1]));case'gyn':return p.gy.length>=+a[1];case'gmv':return new Set(p.gy.map(i=>card(i).cmc)).size>=+a[1];case'del':return new Set(p.gy.flatMap(i=>card(i).t.split(' ').filter(x=>/^(Artifact|Battle|Creature|Enchantment|Instant|Kindred|Land|Planeswalker|Sorcery)$/.test(x)))).size>=4;
    case'g3':return(p.gained||0)>=3;case'dh':return more(q=>q.hand.length);case'dl':return more(lands);case'df':return more(q=>q.life);case'noc':return!all().some(i=>card(i).cr);case'mld':return!s.f&&s.o===p.i&&p.bf.some(i=>i.k===a[1].replace(/‚/g,',')&&i.o===p.i);case'mat':{const A=(G.cb?.atks||[]).map(x=>byId(x.id)).filter(Boolean);return A.some(i=>i.id===s.id)&&A.some(i=>i.k===a[1].replace(/‚/g,',')&&i.c===p.i)}case'fgy':{const q=byId(s.id)||s;return(q.ff==='gy'||it?.from==='gy'&&!it.copy)&&(a[1]!=='Y'||q.o===p.i)} // a permanent, or the spell itself, was cast from a graveyard
    case'gtp':return (it?.subj?.paid||0)>pow(byId(s?.id)||s); // more mana was spent to cast that spell than ~'s power
    case'lpd':{const u=a[1]==='T'?cxo(it).tg:it?.subj;return !!u&&(u.paid||0)<u.mv} // less mana was spent to cast that spell than its mana value (T: the spell this effect countered)
    case'kik':return a[1]?!!((it?.km||0)&+a[1]):!!it?.kick;/* kik!1, kik!2: with its first or second kicker; wkk[!N]: this permanent was kicked */case'wkk':{const k=(byId(s?.id)||s)?.wk||0;return a[1]?!!(k&+a[1]):!!k}case'evk':return !!it?.subj?.kk;/* that spell was kicked */case'prw':return prowled(p,a[1]);case'snk':return sneakTime(p);case'adm':{const c=(it?.spent??s?.spent)?.colors||{};return[...'WUBRG'].some(k=>(c[k]||0)>=3)}/* three mana of the same color */case'cst':return it?.from!=null;case'nh':return it?.fz!=='hand';case'unpaid':return !it?.subj?.paid; /* no mana was spent on that spell */case'nocol':{const t=G.stack.find(x=>x.id===it?.sid);return !!t&&!['W','U','B','R','G'].some(k=>t.spent?.colors?.[k]>0)} /* no colored mana */case'tby':return a[1]==='O'?it?.xc!==p.i:it?.xc===p.i; /* who controls the spell or ability that targets */case'mp':return G.active===p.i&&!G.cb;
    case'fsp':return G.players[it?.subj?.c]?.sp===1;/* the first spell of that player this turn */case'fn':return G.players[it?.subj?.c]?.ns===1;case'sbo':{const u=it?.subj;return u?.o!=null&&u.o!==(it.xc??u.c)}/* the spell's caster doesn't own it */case'my':return G.active===p.i;/* tupd: a permanent entered face down under your control or you turned one face up this turn */case'tupd':return p.tup===G.turns||!!(p.etl?.t===G.turns&&p.etl.L.some(i=>i.vr==='fd'));/* any: every player may activate this ability (openAb) */case'any':return true;case'anyUpkeep':return G.step==='upkeep';case'myDraw':return G.active===p.i&&G.step==='draw';case'uky':return G.active===p.i&&G.step==='upkeep';case'stg':return(it?.tgs||[]).some(id=>{const i=byId(id);return!!i&&fit(i,sourceFilter(a[1],s?.id),p)&&(a[2]!=='Y'||i.c===p.i)});case'etc':{const L=p.etl&&p.etl.t===G.turns?p.etl.L:[];return L.filter(x=>(a[3]!=='o'||x.id!==s?.id)&&fit({...x,id:-1},a[2],p)).length>=+a[1]}case'set':return!!p.etl&&p.etl.t===G.turns&&p.etl.L.some(x=>x.id===s?.id);case'hmx':return foes(p).every(q=>p.hand.length>q.hand.length);case'beforeAttack':return G.active===p.i&&G.declaredTurn!==G.turns&&['upkeep','draw','precombatMain','beginCombat'].includes(G.step);case'srs':{const t=G.tasks?.[0];return G.active===p.i&&!G.stack.length&&!G.cb&&!(t?.t==='stp'&&t.k!==3&&t.k!==5)}case'csp':return(p.sp||0)>=1;case'xl':{const c=it?.subj?.c;return lands(G.players[c!=null&&c!==p.i?c:it?.xc??it?.def??p.i])>lands(p)}case'isc':return(p.isc||0)>=+a[1];case'slv':return!!(byId(s.id)||s).slv;case'lv':return((byId(s.id)||s).lv||1)>=+a[1];case'die':return(G.died||0)>0;case'dieY':return(p.cdd||0)>0;case'rd':return p.rd===G.turns;case'rvt':return p.rvt===G.turns;case'rvc':return p.rvc===G.turns;/* a creature left the battlefield under your control this turn */case'nlw':return G.nlb===G.turns||G.wrp===G.turns;case'lgy':return p.lgy===G.turns;case'cgy':return p.cgy===G.turns;case'exd':return(G.exd||[]).some(c=>c!==p.i);case'cmd':return hasCmd(p);case'dth':{const d=G.players[it?.def??-1];return!!d&&alive().every(q=>q.life<=d.life)}
    case'entn':return(byId(s?.id)||s)?.ent===G.turns; // it entered this turn
    case'att':{if(!a[1])return s.at!=null;const h=hostOf(s);return!!h&&cond(a.slice(1).join('!'),G.players[h.c],h)}/* att!CONDITION: asked for the attached permanent, by its controller */case'sjf':{const i=byId(it?.subj?.id);return!!i&&fit(i,a[1],p)}/* the permanent of the event fits a filter now */case'mn':return(cxo(it).mn||0)>=+(a[1]||1);case'amt':return(it?.amt||0)>=+a[1];case'atm':return(G.cb?.atks||[]).filter(x=>byId(x.id)?.c===p.i).length>=+a[1];case'atf':return(G.cb?.atks||[]).some(x=>{const i=byId(x.id);return i&&(i.c===p.i||a[2]==='A')&&fit(i,a[1],p)});case'tgf':{const x=cxo(it),i=byId(x.tg?.id)||(x.rcn?where(x.tg?.id)?.c:null);/* a card that went from the graveyard to the hand as well */return!!i&&fit(i,a[1],p)}/* what the target was before the first effect on it (noteWas); a third part n: there was a target, and it wasn't */case'tw':{const w=cxo(it).tw?.[a[1]];return a[2]==='n'?w===false:!!w}case'tgt':return(cxo(it).tg?.t||'').includes(a[1]);case'dml':{const d=G.players[it?.def??-1];return!!d&&lands(d)>lands(p)}
    case'sbjcst':return !!it?.subj?.cast; // the permanent that has entered was cast
    case'atpl':{const x=(G.cb?.atks||[]).find(x=>x.id===s?.id);return !!x&&x.pw==null} // this creature attacks a player, no planeswalker
    case'emi':return /^(bf|cmd)$/.test(where(s?.id)?.z||''); // eminence: on the battlefield or in the command zone
    case'stg1':{const L=[...new Set(it?.tgs||[])],i=L.length===1&&!it.tpl&&byId(L[0]);return !!i&&fit(i,a[1],p)} // the spell has one single target, which fits
    case'stgn':return new Set(it?.tgs||[]).size+(+it?.tpl||0)===1; // the spell has one single target, a permanent or a player
    // nthc!FILTER!N[!ZONE]: the spell of the event is the Nth spell like that you cast this turn (from ZONE; nh anywhere but the hand)
    case'fxw':return playedWith(s,it); // the card played was exiled with ~
    case'ffx':return byId(it?.subj?.id)?.ff==='ex'; // that permanent entered from exile
    case'rdw':return p.atkd?.t===G.turns&&attackedWithA(p,s,a[1]); // rdw!FILTER: you attacked with one this turn (S: with ~, cmdr: a commander)
    case'nhA':return alive().every(q=>!q.hand.length); // each player has no cards in hand
    case'lbA':return alive().some(q=>q.lib.length<=+a[1]); // a library has N or fewer cards in it
    case'dmh':{const q=G.players[it?.def??-1];return !!q&&q.hand.length>p.hand.length} // the defending player has more cards in hand than you
    case'pfx':return p.pfx===G.turns; // you played a card from exile this turn
    case'nthc':return num('cbf.'+a[1]+(a[3]?'@'+a[3]:''),p,it)===(+a[2]||1)-1&&(!a[3]||(a[3]==='nh'?it?.fz!=='hand':it?.fz===a[3]));
    case'tga':{const s=eventSpell(it);return !!s&&targetsOf(s).length>0} // the spell of the event has a target
    case'mvp':{const i=byId(s?.id);return !!i&&it?.subj?.mv===pow(i)} // its mana value is ~'s power
    case'flib':return it?.fz==='lib'; // the spell was cast from a library
    case'sng':return !!it?.subj&&p.gy.some(i=>card(i).n===it.subj.n); // it has the same name as a card in your graveyard
    // it shares no creature type with a creature you control or a creature card in your graveyard (Volo)
    case'nct':{const s=eventSpell(it);return !!s&&!sharesType(card(s.c),[...p.bf,...p.gy].filter(i=>card(i).cr))}
    case'istok':return !!s&&isTok(byId(s.id)||s); // this permanent is a token
    case'tok':return !!cxo(it).tok&&(i=>!!i&&fit(i,a[1],p))(byId(cxo(it).tok)); // the last token created by this effect fits
    case'dcf':return it?.by!=null;/* an opponent's spell or ability caused the discard (wx) */
    case'cov':return new Set(p.bf.filter(i=>card(i).cr).map(pow)).size>=3;case'sp0':return!p.sp;case'sp1':return(p.sp||0)===1;case'spn1':return(p.spn||0)===1;case'gol':return(p.gained||0)>0||(p.lost||0)>0;case'ob':{const b=byId(s?.id)||s;if(!b||b.obe===G.ev)return false;b.obe=G.ev;if(s)s.obe=G.ev;return true} /* "whenever one or more …": once per event */case'dfc':{const x=(G.cb?.atks||[]).find(x=>x.id===s?.id),d=x&&G.players[x.def];return!!d&&d.bf.filter(i=>fit(i,a[1],d)).length>=+(a[2]||1)}case'lp0':return!p.land;case'nsl':return!(G.spl?.n);case'tsl':return(G.spl?.mx||0)>=2;case'gyc':return p.gy.filter(i=>fit(i,a[1],p)).length>=+a[2];case'dsc':return p.dsc===G.turns;case'fex':return it?.fz==='ex';case'tpa':return(byId(s.id)||s).tpa===G.an;case'd7':return foes(p).some(q=>(q.lost||0)>=7);case'oll':return foes(p).some(q=>q.lost>0);case'iatk':return(G.cb?.atks||[]).some(x=>x.id===s?.id);case'odd':return foes(p).some(q=>q.dmgd>0);case'hle':return p.hand.length<=+a[1];case'cbl':if(p.bf.length>=10)p.cbl=1;return!!p.cbl;case'tct':return!!p.lib[0]&&card(p.lib[0]).cr&&fit(p.lib[0],'@',p);case'asc2':return(byId(s.id)||s).mgn===+a[1];case'c1':return cnt(byId(s.id)||s,'p1')>=+a[1];case'cn':return cnt(byId(s.id)||s,a[1])>=+(a[2]||1);case'cs':return allC(byId(s.id)||s)>=+(a[1]||1);case'hc':return(it?.subj?.cc||0)>0;case'hp1':return(it?.subj?.p1c||0)>0;case'x':return(it?.x||0)>=+a[1];case'sad':return(byId(s.id)||s).sad===G.turns;case'pf':return!!it?.first;case'ev':return!!it?.evk;case'dcl':return!!it?.decl;case'fh':return it?.from==='hand';case'trn':return(G.cb?.atks||[]).some(x=>x.id!==s.id&&byId(x.id)?.c===p.i&&pow(byId(x.id))>pow(byId(s.id)||s));case'mk':return(p.pm?.[a[1]]||0)>=+a[2];case'ut':{const i=byId(s.id);return!!i&&!i.tap}case'al':return G.cb?.atks.length===1;case'hl':{const h=byId(s.at);return!!h&&card(h).leg}case'hh':{const h=byId(s.at);return!!h&&isT(card(h),'Human')}case'hu':{const h=byId(s.at);return!!h&&!h.tap}case'topc':return!!p.lib[0]&&fit(p.lib[0],a[1],p);case'tcr':return!!p.lib[0]&&card(p.lib[0]).cr;case'qc':return((byId(s.id)||s).qc||0)>=+a[1];case'fly':return!!it?.subj&&!!byId(it.subj.id)&&has(byId(it.subj.id),'F');case'zh':return!!p.zh;}
  return true;
}
// the player declared such a creature as an attacker this turn, whatever became of it
function attackedWithA(p,s,F){
  if(F==='S')return p.atkd.L.includes(s?.id+':'+(s?.objectId??0));
  if(F==='cmdr')return (p.atkd.A||[]).some(e=>e.cmd);
  return seenThisWay(p.atkd.A,F,p)>0;
}
