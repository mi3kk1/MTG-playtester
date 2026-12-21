// ---------- Table layout for wide screens ----------
// Inserted by the build at /*TABLE*/ in ui.js, before /*PLUS*/. It wraps render(): after the normal table is drawn it adds,
// on wide screens only, a side panel (stack and a log with card pictures), the floating mana and the player markers,
// graveyard and exile buttons on every opponent, a "taking turn" label, a large view of an opponent's board on hover,
// and the playmat. It changes no game state: every button it adds uses an existing handler (data-a), so solo and
// online play, undo and drag and drop work unchanged. Narrow screens keep the normal table.
const TABLE=(()=>{
  const WQ=matchMedia('(min-width:1100px) and (min-height:640px)'),HQ=matchMedia('(hover:hover)');
  const MATS=[['teal','Teal glass'],['night','Night sky'],['ember','Ember'],['forest','Forest'],['slate','Slate'],['own','Own picture']];
  const on=()=>WQ.matches&&U.view==='game'&&!!G&&!!$('.game');
  const TB=(a,t,x='')=>`<button type="button" class="tb" data-a="${a}" ${x}>${t}</button>`;
  const ch=(t,x='',tt='')=>`<span class="tch${x?' '+x:''}"${tt?` title="${esc(tt)}"`:''}>${t}</span>`;

  // ---- playmat: a preset, or a picture of the player's own that stays in this browser (IndexedDB), never sent anywhere
  let matUrl=null;
  const matOk=v=>MATS.some(m=>m[0]===v);
  const idb=(fn,rw)=>new Promise((ok,no)=>{let r;try{r=indexedDB.open('ctt-mat',1)}catch(e){return no(e)}
    r.onupgradeneeded=()=>r.result.createObjectStore('m');r.onerror=()=>no(r.error);
    r.onsuccess=()=>{const db=r.result,tx=db.transaction('m',rw?'readwrite':'readonly'),st=tx.objectStore('m');const q=fn(st);tx.oncomplete=()=>{db.close();ok(q?.result)};tx.onerror=()=>{db.close();no(tx.error)}}});
  const sniff=async f=>{const h=new Uint8Array(await f.slice(0,12).arrayBuffer());
    if(h[0]===0x89&&h[1]===0x50&&h[2]===0x4E&&h[3]===0x47)return'image/png';
    if(h[0]===0xFF&&h[1]===0xD8&&h[2]===0xFF)return'image/jpeg';
    if(h[0]===0x52&&h[1]===0x49&&h[2]===0x46&&h[3]===0x46&&h[8]===0x57&&h[9]===0x45&&h[10]===0x42&&h[11]===0x50)return'image/webp';
    return''};
  const useBlob=b=>new Promise(ok=>{const u=URL.createObjectURL(b),im=new Image();im.onload=()=>{if(matUrl)URL.revokeObjectURL(matUrl);matUrl=u;ok(true)};im.onerror=()=>{URL.revokeObjectURL(u);ok(false)};im.src=u});
  async function matFile(f){
    if(!f)return;const say=(m,b)=>PLUS.toast(m,b);
    if(f.size>5*1024*1024)return say('That picture is larger than 5 MB.',1);
    const type=await sniff(f);if(!type)return say('Only PNG, JPEG or WebP pictures can be used.',1);
    const b=new Blob([await f.arrayBuffer()],{type});
    if(!await useBlob(b))return say('That picture could not be opened.',1);
    S.mat='own';save();try{await idb((st)=>st.put(b,'img'),1)}catch{say('The picture is used now, but this browser could not keep it for next time.')}
    render()}
  idb(st=>st.get('img')).then(b=>b instanceof Blob&&b.size<=5*1024*1024?useBlob(b):false).then(x=>{if(x&&S.mat==='own')look()}).catch(()=>{});

  // ---- log with card pictures: a card is shown when its name appears in the line and the card is visible to this seat
  let nm=null,nmKey='';
  function names(){
    const key=G.lc+'|'+G.players.map(p=>p.bf.length+'.'+p.gy.length+'.'+p.ex.length+'.'+p.hand.length).join(',')+'|'+G.stack.length;
    if(key===nmKey&&nm)return nm;nmKey=key;const M=new Map();
    const add=i=>{if(!i||i.id==null||i.id<0||i.k===HIDK)return;const c=card(i);if(!c?.n||c.n.length<3)return;for(const n of[c.n,c.n.split(',')[0]])if(n.length>=3&&!M.has(n))M.set(n,i)};
    for(const p of G.players){for(const z of['bf','gy','ex','cmd'])for(const i of p[z]||[])add(i);if(p.i===HU)for(const i of p.hand)add(i)}
    for(const s of G.stack)add(s.c);
    nm=[...M.entries()].sort((a,b)=>b[0].length-a[0].length);return nm}
  // player names are blanked first, so "Mishra attacks" does not point at the card "Mishra, Eminent One"
  const reEsc=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  // every visible card name in a log line becomes a button: pointing at it shows the card, clicking pins it
  function linkify(s){let m=s;for(const p of G.players)if(p.name)m=m.replace(new RegExp(reEsc(p.name)+'(?!,)','g'),x=>' '.repeat(x.length));
    const N=names(),R=[];let at=0;
    for(;;){let b=null;for(const[n,i]of N){const k=m.indexOf(n,at);if(k>=0&&(!b||k<b.k))b={k,n,i}}
      if(!b){R.push(esc(s.slice(at)));break}
      R.push(esc(s.slice(at,b.k)),`<button type="button" class="tcn" data-a="tpin" data-id="${b.i.id}">${esc(s.slice(b.k,b.k+b.n.length))}</button>`);at=b.k+b.n.length}
    return R.join('')}

  // ---- seat colours: every player has a colour and a shape of their own (told apart with colour blindness too).
  // Chosen per seat in the game menu and kept in this browser; seat 0 is always the local player.
  const COLS=[['Sky','#56B4E9','ci'],['Orange','#E69F00','tr'],['Pink','#CC79A7','sq'],['Yellow','#F0E442','di'],['Green','#3CC79F','pe'],['Vermilion','#F07B3F','he'],['Blue','#8AB4FF','st'],['Grey','#C9D1CF','cr']];
  const SHAPE={ci:'circle',tr:'triangle',sq:'square',di:'diamond',pe:'pentagon',he:'hexagon',st:'star',cr:'cross'};
  const rs=p=>{const n=G.players.length;return((p.i-HU)%n+n)%n};
  const colOf=p=>{const k=S.tcol?.[rs(p)];return COLS[Number.isInteger(k)&&COLS[k]?k:rs(p)%COLS.length]};
  const sym=p=>{const c=colOf(p);return`<i class="tsy tsy-${c[2]}" style="--sc:${c[1]}" aria-hidden="true"></i>`};
  const who=x=>{const p=G.players[x];return p?`<b class="tpn" style="--sc:${colOf(p)[1]}">${sym(p)}${p.i===HU?'You':esc(p.name)}</b>`:`<b class="tpn">${esc(pn(x))}</b>`};

  // a log line as a chip: seat symbol and the player's name in their colour, then the line with card names to point at
  function tline(r,k){const p=G.players[r.p];let t=r.l.s,nm='';
    if(p){const n=p.i===HU?'You':p.name;if(n&&t.startsWith(n+' ')){nm=`<b class="tln" style="--sc:${colOf(p)[1]}">${esc(n)}</b>`;t=t.slice(n.length+1)}}
    return`<span class="ttl o${k} ${bad(r.l.k)}">${p?sym(p):''}${nm}<span>${linkify(t)}</span></span>`}
  // ---- log: one line with the latest actions; "Log" opens the recent turns as a panel on the right
  function lines(n){const R=[];for(const b of blocks(G.log.slice(-80)).reverse().map(lnew))for(const x of b.S)for(const l of x.L){R.push({p:x.p,l});if(R.length>=n)return R}return R}
  const ticker=()=>`<div class="ttk" role="log" aria-label="Latest actions">${TB('tlog','Log',`aria-expanded="${!!U.tlog}" title="Recent turns (opens on the right)"`)}${lines(3).map((r,k)=>tline(r,k)).join('')||'<span class="dim">Nothing happened yet.</span>'}</div>`;
  function drawer(){if(!U.tlog)return'';const B=blocks(G.log.slice(-200)).slice(-8).reverse().map(lnew);
    return`<aside class="tdrw" aria-label="Log"><div class="tlh"><b>Log</b><span class="row">${TB('showlog','All turns')}${TB('tlog','✕','aria-label="Close the log"')}</span></div><div class="tlb">${B.map((b,k)=>`<details${k<2?' open':''}><summary>${esc(b.t)}</summary>${b.S.map(x=>`<div class="tlp">${who(x.p)}</div>`+x.L.map(l=>`<div class="tl ${bad(l.k)}"><span>${linkify(l.s)}</span></div>`).join('')).join('')||'<p class="dim">Nothing happened.</p>'}</details>`).join('')}</div></aside>`}

  // ---- card details: pointing at a card shows them large over the right part of your battlefield (#hov);
  // a clicked card, a card name clicked in the log, or "Details" in a hand card's menu pins them until closed
  function pinned(){let id=U.tpin??null,own=0;
    if(id==null&&U.sel!=null&&!U.mode){const w=where(U.sel);if(w&&(w.z!=='hand'||U.tdet===U.sel)){id=U.sel;own=w.z==='hand'}}
    const i=id!=null&&cOf(id);if(!i){U.tpin=null;return''}
    return`<aside id="tpin" class="tov" aria-label="Card details, pinned"><div class="tovh"><span class="tch tpl">Pinned</span>${TB('tunpin','✕','aria-label="Close the details"')}</div>${cinfo(i,own?{pay:1}:{})}</aside>`}
  function ovPos(){const f=$('.game .fld');if(!f)return;const r=f.getBoundingClientRect(),z=+tz(),w=Math.min(720*z,r.width*.62),d=U.tlog?Math.min(480*z,innerWidth*.4):0,R=Math.min(r.right,innerWidth-d)-12,st=document.documentElement.style;
    st.setProperty('--ovx',(R-w)+'px');st.setProperty('--ovy',(r.top+12)+'px');st.setProperty('--ovw',w+'px');st.setProperty('--ovh',Math.max(200,r.height-24)+'px');st.setProperty('--dwb',Math.max(0,innerHeight-r.bottom)+'px')}
  Object.assign(H,{tlog(){U.tlog=!U.tlog;render()},tpin(d){const id=+d.id;U.tpin=U.tpin===id?null:id;render()},
    tunpin(){U.tpin=U.tdet=null;U.sel=null;render()},tdet(){U.tdet=U.sel;render()}});
  for(const a of['tlog','tpin','tunpin','tdet'])NETVIEW.add(a);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&on()&&(U.tpin!=null||U.tlog)){U.tpin=null;U.tlog=false;render()}},true);
  // hand cards show nothing large on hover (they only come to the front); a card name in the log does
  app.addEventListener('mouseover',e=>{if(!on())return;const h=$('#hov');if(!h)return;
    if(e.target.closest?.('.hand .c')){h.innerHTML='';h.className='';return}
    const n=e.target.closest?.('.tcn[data-id],.tlr[data-id]'),i=n&&cOf(+n.dataset.id);if(!i)return;U.hc=-2;h.innerHTML=cinfo(i);h.className='on'});

  // ---- turn order, starting with the player taking the turn; room for each player's stops later (yours: the Stop button)
  function order(){const n=G.players.length,a=Math.max(0,G.active??0),L=[],net=!!(NET.srv&&NET.spec),sel=U.tsel??0;
    for(let k=0;k<n;k++){const p=G.players[(a+k)%n];if(!p||p.dead)continue;const me=p.i===HU,t=p.i===G.active,w=rs(p),ns=net?0:stops(w).length,nm=me?'You':esc(p.name);
      const tt=`${nm}${t?': taking turn':''}${ns?` · ${ns} stop${ns>1?'s':''} set`:''}${me&&U.hold?' · paused':''}`,inner=`${sym(p)}<span>${nm}</span>${ns||(me&&U.hold)?'<i class="tstop" role="img" aria-label="Stop set"></i>':''}`;
      L.push(net?`<span class="tps${t?' on':''}" style="--sc:${colOf(p)[1]}" title="${tt}">${inner}</span>`:`<button type="button" class="tps${t?' on':''}${w===sel?' pick':''}" style="--sc:${colOf(p)[1]}" data-a="tsel" data-r="${w}" aria-pressed="${w===sel}" title="${tt}. Click to show this player’s stops">${inner}</button>`)}
    return(net?'':stopStrip())+`<div class="tprio" aria-label="Turn order">${L.join('')}</div>`}

  // ---- stops: phases where the game halts for you (solo and online), chosen for your own turn and for the opponents' turns
  // per seat (counted from you, like the seat colours) and per phase of that player's turn. They are kept in this browser
  // (S.tstop7) and sent to the game as the command 'stops' (G.stops[you] = bits per seat), so the engine halts there:
  // Untap/Upkeep after the untap and the upkeep triggers, Draw after the draw, Main 1 at its end (before combat), Combat after
  // attackers are declared, Main 2 at its end, End in the end step. On your own turn the game waits in your main phases anyway,
  // so there only Untap, Upkeep and End. "Moment!" (S.tmom seconds): a window to halt someone else's triggered ability.
  const PH7=['Untap','Upkeep','Draw','Main 1','Combat','Main 2','End'],okK=(w,k)=>w===0?[0,1,6].includes(k):k>=0&&k<7,HIT={1:[0,1]},MOM=[0,2,3,5,8];
  function phaseNow(){const a=G.players[G.active],T=G.tasks;if(!a)return-1;const st=stopNow();if(st)return st.k;if(T.some(t=>t.t==='t2'&&t.p===a.i))return 1;if(G.cb)return 4;
    if(!a.ai)return G.mine?(G.atkd===G.turns?5:3):G.stack.length?3:6;if(T[0]?.t==='attack'||T[0]?.t==='attack2')return 4;return T.findIndex(t=>t.t==='attack'||t.t==='attack2')>=0?3:T[0]?.t==='main'?5:6}
  const stops=w=>{const L=S.tstop7?.[w];return Array.isArray(L)?L.filter(k=>okK(w,k)):[]};
  const momS=()=>MOM.includes(+S.tmom)?+S.tmom:0;
  // the game learns your stops and Moment! seconds whenever they differ from what it has
  function syncStops(){if(!G||G.over||G.net&&(!NET.srv||NET.spec||NET.wait)||U.view!=='game')return;const me=ME();if(!me||me.dead||me.ai)return;
    const b={};for(const p of G.players){const v=stops(rs(p)).reduce((s,k)=>s|1<<k,0);if(v)b[p.i]=v}
    const m=momS(),full=!!S.fullPriority,key=JSON.stringify([b,m,full]);if(JSON.stringify([G.stops?.[HU]||{},+G.mom?.[HU]||0,!!G.fullPriority?.[HU]])===key||U.tstk===key&&G.net)return;
    U.tstk=key;cmd('stops',{b,m,full})}
  // one strip of 7 phases above the player tiles; it shows and changes the stops of the tile picked below it
  function stopStrip(){const w=U.tsel??0,p=G.players.find(q=>rs(q)===w)||ME(),a=G.players[G.active],k0=a&&rs(a)===w?phaseNow():-1,L=stops(w),me=p.i===HU,m=momS();
    return`<div class="tsst"><span>Stops in <b style="color:${colOf(p)[1]}">${me?'your turn':esc(p.name)+'’s turn'}</b></span><div class="tseg" role="group" aria-label="Stops">${PH7.map((n,k)=>{const ok=okK(w,k),on=L.includes(k),now=(HIT[k0]||[k0]).includes(k);
      return`<button type="button" class="${on?'on':''}${now?' now':''}" style="--sc:${colOf(p)[1]}" data-a="tstg" data-k="${k}"${ok?'':' disabled'} aria-pressed="${on}" title="${n}${ok?on?': stop set (click to remove)':': click to set a stop':': not needed, the game waits for you here'}${now?' · now':''}"></button>`}).join('')}</div><button type="button" class="tmom${m?' on':''}" data-a="tmom" aria-pressed="${!!m}" title="Moment!: when someone else’s triggered ability goes on the stack, you get ${m||'a few'} seconds to halt it and respond.${m?'':' Off.'} Click to change.">Moment! ${m?m+' s':'off'}</button></div>`}
  const autoBtn=()=>`<button type="button" class="b tauto${U.tauto?' on':''}" data-a="tauto" aria-pressed="${!!U.tauto}" title="Pass automatically whenever you need not decide anything; stops still halt">${U.tauto?'Auto-pass on':'Auto-pass'}</button>`;
  H.tsel=d=>{const r=+d.r;if(r>=0&&r<8){U.tsel=r;render()}};
  H.tstg=d=>{const w=U.tsel??0,k=+d.k;if(!okK(w,k))return;const o=S.tstop7&&typeof S.tstop7==='object'&&!Array.isArray(S.tstop7)?{...S.tstop7}:{},L=new Set(stops(w));L.has(k)?L.delete(k):L.add(k);o[w]=[...L].sort();S.tstop7=o;save();render()};
  H.tmom=()=>{S.tmom=MOM[(MOM.indexOf(momS())+1)%MOM.length];save();render()};
  H.tpriority=()=>{S.fullPriority=!S.fullPriority;save();render()};
  H.tauto=()=>{U.tauto=!U.tauto;render();if(U.tauto&&!U.wait)return;if(U.tauto&&['step','stack','moment'].includes(U.wait))go()};


  // ---- the stack: spells, copies and triggered abilities on it (top first), then your own effects that wait to be done
  function stackPanel(skip){
    const T=ME().tr||[],S0=[...G.stack].reverse().slice(skip?1:0);if(!S0.length&&!T.length)return'';
    // one compact line per entry; equal entries next to each other are counted instead of repeated
    const G0=[];for(const it of S0){const r=stRow(it),k=[it.p,it.c.k,kind(it),r.w].join('|'),l=G0.at(-1);if(l&&l.k===k)l.n++;else G0.push({k,it,r,n:1})}
    const R=G0.map(({it,r,n},x)=>`<div class="tsr${x?'':' top'}${r.mine?' me':hits1(it)?' bd':''}${r.lost?' lost':''}" data-sid="${it.id}"><span class="tth">${cardEl(it.c,{a:'noop'})}</span><span><b>${esc(r.c.n)}${n>1?` <em>×${n}</em>`:''}</b><small>${G.players[it.p]?sym(G.players[it.p]):''}${kind(it)} · ${r.mine?'You':esc(r.p?.name||'')}</small><i>${esc(r.w)}</i></span></div>`);
    const W=T.map(t=>`<div class="tsr me wt"><span class="tth">${cardEl({...t.src,id:-9-t.id},{a:'noop'})}</span><span><b>${esc(t.n)}${t.k>1?' ×'+t.k:''}</b><small>Your ability, waiting</small><i>${esc(cap(fxTn(t.f,tnum(t))||'Effect'))}</i></span></div>`);
    return`<section class="tstk${S0.length+T.length>2?' big':''}" aria-label="Stack"><div class="tlh"><b>${skip?'Below on the stack':'Stack'}${S0.length>1?' · '+S0.length:''}</b><span class="dim">${skip?'':'top resolves first'}</span></div>${R.join('')}${W.length?`<p class="tlp">Waiting for you</p>${W.join('')}`:''}</section>`}
  const kind=it=>it.trig?(it.ab?'Activated ability':'Triggered ability'):it.copy?'Copy':card(it.c).perm?'Permanent spell':'Spell';
  // pointer on a stack entry: the detail area shows that entry large, and only its arrows are drawn
  function stackInfo(it){const r=stRow(it),i=cOf(it.c.id)||it.c;
    return`<p class="dim">${kind(it)} · ${r.mine?'yours':esc(r.p?.name||'')}${G.stack.at(-1)===it?' · resolves next':''}</p><p class="big">${esc(r.w)}</p>`+cinfo(i)}
  app.addEventListener('mouseover',e=>{if(!on()||U.view!=='game')return;const r=e.target.closest?.('.tsr[data-sid]'),sid=r?+r.dataset.sid:null;
    if(sid!==(U.hst??null)){U.hst=sid;try{AR=rel();arrows()}catch(x){}}
    if(sid==null)return;const it=G.stack.find(s=>s.id===sid),h=$('#hov');if(!it||!h)return;U.hc=-1;h.innerHTML=stackInfo(it);h.className='on'});

  // ---- mana pool and player markers (both open the existing stats pop-up, where they can be changed)
  function mana(p){const K=[...new Set(['W','U','B','R','G','C',...Object.keys(p.pool).filter(k=>p.pool[k]>0)])],t=K.reduce((a,k)=>a+(p.pool[k]||0),0);
    return`<button class="tm" data-a="pl" data-p="${HU}" aria-label="Floating mana: ${t}. Open to change">${K.map(k=>`<span class="${p.pool[k]>0?'':'z'}">${pips(k)}<b>${p.pool[k]||0}</b></span>`).join('')}</button>`}
  function marks(p){const cd=cdOf(p),R=[ch(`Hand ${p.hand.length}`),ch(`Mana ${avail(p)}`,'','Mana you can still produce')];
    if(cd)R.push(ch(`Cmdr. ${cd}/21`,'bad','Most commander damage taken from one commander'));
    if(p.pm?.poison)R.push(ch(`☠ ${p.pm.poison}/10`,'bad','Poison counters'));
    if(p.pm?.energy)R.push(ch(`⚡ ${p.pm.energy}`,'','Energy'));
    if(p.pm?.experience)R.push(ch(`XP ${p.pm.experience}`,'','Experience'));
    if(p.ring)R.push(ch(`Ring ${p.ring}/4`));
    if(G.mon===HU)R.push(ch('♛ Monarch'));if(G.ini===HU)R.push(ch('Initiative'));
    for(const i of p.em||[])R.push(ch(esc(card(i).n),'',descr(card(i)).join(' · ')));
    return`<button class="tk" data-a="pl" data-p="${HU}" aria-label="Your markers. Open to change">${R.join('')}</button>`}

  // ---- opponents: piles, "taking turn", and a large view of the board while the pointer is on it
  // header: name and seat symbol large, life large; below it chips for hand, mana, library, graveyard, exile and markers;
  // the lands as a short list right of the cards: one small icon per land, turned when tapped
  function foeChips(p){const cd=cdOf(p),tcd=cdBy(p),R=[ch(`Hand ${p.hand.length}`),ch(`${avail(p)} mana open`),ch(`Library ${p.lib.length}`),
      TB('zone',`Graveyard ${p.gy.length}`,`data-p="${p.i}" data-z="gy"`),TB('zone',`Exile ${p.ex.length}`,`data-p="${p.i}" data-z="ex"`)];
    if(G.mon===p.i)R.push(ch('♛ Monarch'));if(G.ini===p.i)R.push(ch('Initiative'));if(p.dg)R.push(ch(esc(DGN[p.dg.d].R[p.dg.r][0])));
    if(p.pm?.poison)R.push(ch(`☠ ${p.pm.poison}/10`,'bad','Poison counters'));if(p.pm?.energy)R.push(ch(`⚡ ${p.pm.energy}`,'','Energy'));if(p.pm?.experience)R.push(ch(`XP ${p.pm.experience}`,'','Experience'));
    if(cd)R.push(ch(`Cmdr. ${cd}/21`,'','Most commander damage taken from one commander'));if(tcd)R.push(ch(`${tcd}/21 to you`,'bad','Commander damage this player dealt to you'));
    return`<div class="tfch">${R.join('')}</div>`}
  function landList(p){const L=p.bf.filter(i=>card(i).land&&!card(i).cr);if(!L.length)return'<div class="tlnd"><span class="tlbl">No lands</span></div>';
    const M=new Map();for(const i of L){const n=card(i).n,g=M.get(n)||{i,n,k:kcol(card(i)),t:0,a:0};g.a++;if(i.tap)g.t++;M.set(n,g)}
    const R=[...M.values()].sort((a,b)=>b.a-a.a||a.n.localeCompare(b.n)),up=L.filter(i=>!i.tap).length;
    return`<div class="tlnd${R.length>5?' two':''}" role="group" aria-label="Lands"><span class="tlbl">Lands · ${L.length}<span> · ${up} untapped</span></span>${R.map(g=>{const sh=Math.min(g.a,6);
      return`<button type="button" class="tlr" data-a="tpin" data-id="${g.i.id}" title="${esc(g.n)}: ${g.a}${g.t?`, ${g.t} tapped`:', all untapped'}"><span>${esc(g.n)}</span><i class="tli" aria-hidden="true">${Array.from({length:sh},(_,k)=>`<i class="k${g.k}${k>=sh-Math.min(g.t,sh)?' tp':''}"></i>`).join('')}</i>${g.a>6?`<b>+${g.a-6}</b>`:''}</button>`}).join('')}</div>`}
  function foeExtras(){
    for(const e of document.querySelectorAll('.game .foe[data-pl]')){const p=G.players[+e.dataset.pl];if(!p)continue;
      e.style.setProperty('--sc',colOf(p)[1]);const hb=e.querySelector('.hd b');hb?.insertAdjacentHTML('afterbegin',sym(p));
      if(G.active===p.i&&!p.dead)hb?.insertAdjacentHTML('afterend','<span class="trn">Taking turn</span>');
      if(p.dead)continue;
      e.querySelector('.hd')?.insertAdjacentHTML('afterend',foeChips(p));
      const fc=e.querySelector('.fc');if(!fc)continue;fc.querySelector('.ti[data-a="lands"]')?.remove();
      const w=document.createElement('div');w.className='tfr';fc.before(w);w.append(fc);w.insertAdjacentHTML('beforeend',landList(p))}}
  let zp=null,zt=0;
  function big(p){
    const L=p.bf.filter(i=>card(i).land&&!card(i).cr),C=p.bf.filter(i=>card(i).cr).sort((a,b)=>val(b)-val(a)),cd=cdOf(p),tcd=cdBy(p);
    const sec=(t,h)=>h?`<section><h3>${t}</h3><div class="tzr">${h}</div></section>`:'';
    const R=[ch(`${p.hand.length} in hand`),ch(`Library ${p.lib.length}`),ch(`${avail(p)} mana open`)];
    if(p.pm?.poison)R.push(ch(`☠ ${p.pm.poison}/10 poison`,'bad'));if(p.pm?.energy)R.push(ch(`⚡ ${p.pm.energy} energy`));if(p.pm?.experience)R.push(ch(`XP ${p.pm.experience}`));
    if(G.mon===p.i)R.push(ch('♛ Monarch'));if(G.ini===p.i)R.push(ch('Initiative'));if(cd)R.push(ch(`${cd}/21 commander damage taken`));if(tcd)R.push(ch(`${tcd}/21 commander damage to you`,'bad'));
    const pool=Object.entries(p.pool||{}).filter(x=>x[1]>0);if(pool.length)R.push(ch(pool.map(([k,n])=>pips(k)+n).join(' '),'','Floating mana'));
    const gy=[...p.gy].reverse();
    return`<div class="tzh"><b>${esc(p.name)}</b>${G.active===p.i?'<span class="trn">Taking turn</span>':''}<span class="dim">Point at a card to read it on the right</span><strong>${p.dead?'†':p.life}</strong></div><div class="tzc">${R.join('')}</div>
      ${sec('Command zone',p.cmd.map(i=>cardEl(i)).join(''))}${sec('Creatures',groups(C).map(bfCard).join(''))}${zones(p).map(z=>sec(esc(z.n),groups(z.L).map(bfCard).join(''))).join('')}${sec(`Lands (${L.length})`,groups(L).map(bfCard).join(''))}
      <section><h3>Graveyard and exile</h3><div class="tzr">${gy.slice(0,8).map(i=>cardEl(i)).join('')||'<span class="dim">Graveyard empty</span>'}${gy.length>8?`<span class="dim">and ${gy.length-8} more</span>`:''}</div><div class="row">${TB('zone',`Whole graveyard (${p.gy.length})`,`data-p="${p.i}" data-z="gy"`)}${TB('zone',`Exile (${p.ex.length})`,`data-p="${p.i}" data-z="ex"`)}</div></section>`}
  function zoom(){
    $('#tzm')?.remove();const p=zp!=null&&G.players[zp],f=$('.game .fld');if(!p||p.dead||!f||!on()||U.dlg){if(U.dlg)zp=null;return}
    const r=f.getBoundingClientRect(),e=document.createElement('div');e.id='tzm';e.className='tzm';e.setAttribute('role','region');e.setAttribute('aria-label',`Board of ${p.name}`);
    e.style.left=r.left+'px';e.style.top=r.top+'px';e.style.width=Math.min(r.width,760)+'px';e.style.maxHeight=r.height+'px';e.innerHTML=big(p);app.append(e)}
  const openZ=i=>{clearTimeout(zt);if(zp===i&&$('#tzm'))return;zt=setTimeout(()=>{zp=i;zoom()},zp==null?160:380)};
  const closeZ=(d=260)=>{clearTimeout(zt);zt=setTimeout(()=>{zp=null;$('#tzm')?.remove()},d)};
  app.addEventListener('mouseover',e=>{if(!on()||!HQ.matches)return;if(e.target.closest('#tzm')){clearTimeout(zt);return}
    const f=e.target.closest('.foe[data-pl]');if(f&&!document.body.classList.contains('dragging'))openZ(+f.dataset.pl);else if(zp!=null||zt)closeZ(e.target.matches('.game,.foes')?260:0)}); // the short delay lets the pointer cross the gap between board and view
  app.addEventListener('mouseleave',()=>closeZ(0));
  addEventListener('keydown',e=>{if(e.key==='Escape'&&zp!=null){closeZ(0)}},true);
  app.addEventListener('pointerdown',e=>{if(zp!=null&&!e.target.closest('#tzm,.foe'))closeZ(0)});

  // ---- hand: a gentle fan, the cards overlap a little and lift on hover
  // card size follows the space of the bottom row: as tall as the row allows, narrower only when many cards must fit
  function fan(){const h=$('.game .hand'),H=[...document.querySelectorAll('.game .hand>.c,.game .hand>.xpk')],n=H.length,m=(n-1)/2;
    if(h&&n){const ov=.14,byH=(h.clientHeight-26)/1.3934,byW=(h.clientWidth-24)/(n-(n-1)*ov);h.style.setProperty('--hw',Math.max(56,Math.min(byH,byW,300))+'px')}
    H.forEach((e,k)=>{e.style.setProperty('--fr',((k-m)*Math.min(1.2,8/n)).toFixed(2)+'deg');e.style.setProperty('--fy',(Math.abs(k-m)**1.6*Math.min(1.2,8/n)).toFixed(1)+'px')})}

  // opponents' cards grow with their panel; smaller again only when they do not fit
  const tz=()=>Math.max(1,Math.min(innerWidth/1600,innerHeight/950,1.8)).toFixed(3);
  // your battlefield grows with the window as well, as far as it fits
  function fieldSize(){const f=$('.game .fld'),z=+tz();if(!f)return;const s0=parseFloat(f.style.getPropertyValue('--s'))||1;
    for(let s=Math.min(1.25*z,2.2);s>s0;s-=.05){f.style.setProperty('--s',s.toFixed(2));if(f.scrollHeight<=f.clientHeight+1&&f.scrollWidth<=f.clientWidth+1)return}f.style.setProperty('--s',s0)}
  function foeSize(){for(const e of document.querySelectorAll('.game .foe .fc')){const H=e.clientHeight;if(!H)continue;
    shrinkFit(e,'--w0',Math.min(150,Math.floor((H-10)/1.3934)),36,4,'px')}}
  // ---- look of every screen: teal glass on the playmat (default), or the classic light/dark look of the Appearance option
  const LOOKS=[['glass','Teal glass on the playmat'],['classic','Classic']];
  const glass=()=>S.look!=='classic';
  function look(){const r=document.documentElement;
    if(glass())r.dataset.look='glass';else delete r.dataset.look;
    const m=matOk(S.mat)?S.mat:'teal';r.dataset.mat=m==='own'&&!matUrl?'teal':m;
    if(m==='own'&&matUrl)r.style.setProperty('--matimg',`url("${matUrl}")`);else r.style.removeProperty('--matimg');
    r.style.setProperty('--tz',WQ.matches?tz():'1')}
  const pick=(id,c,label,L,v,dis=()=>false)=>`<label>${label}<select id="${id}" data-c="${c}">${L.map(([k,t])=>`<option value="${k}"${v===k?' selected':''}${dis(k)?' disabled':''}>${t}</option>`).join('')}</select></label>`;
  const matControls=()=>pick('tlook','tlook','Look',LOOKS,glass()?'glass':'classic')+pick('tmat','tmat','Playmat',MATS,matOk(S.mat)?S.mat:'teal',k=>k==='own'&&!matUrl)+
    `<label class="b tfile">Use your own picture (PNG, JPEG or WebP, up to 5 MB)<input type="file" data-c="tmatf" accept="image/png,image/jpeg,image/webp"></label>`;
  // added to the game menu and to the options on the start page
  const seatControls=()=>`<fieldset class="tcolf"><legend>Seat colours</legend>${G.players.map(p=>{const cur=COLS.indexOf(colOf(p));return`<label>${sym(p)}${p.i===HU?'You':esc(p.name)}<select data-c="tcol" data-r="${rs(p)}">${COLS.map((c,k)=>`<option value="${k}"${k===cur?' selected':''}>${c[0]} (${SHAPE[c[2]]})</option>`).join('')}</select></label>`}).join('')}</fieldset>`;
  function matMenu(){const e=$('#pop');if(!U.more||!e||e.querySelector('#tmat'))return;
    e.querySelector('label')?.insertAdjacentHTML('beforebegin',seatControls()+matControls()+'<p class="dim">Your own picture stays in this browser and is not sent to anyone.</p>');place()}
  function setupOpts(){const o=$('.setup .opts');if(!o||o.querySelector('#tmat'))return;o.insertAdjacentHTML('beforeend',matControls())}
  app.addEventListener('change',e=>{const t=e.target,c=t.dataset?.c;
    if(c==='tlook'){S.look=t.value==='classic'?'classic':'glass';save();U.more=0;render()}
    else if(c==='tmat'){if(matOk(t.value)&&(t.value!=='own'||matUrl)){S.mat=t.value;save()}render()}
    else if(c==='tmatf'){const f=t.files?.[0];t.value='';matFile(f)}
    else if(c==='tcol'){const r=+t.dataset.r,k=+t.value;if(r>=0&&r<8&&COLS[k]){S.tcol=[...(Array.isArray(S.tcol)?S.tcol:[])];S.tcol[r]=k;save()}render()}});
  // the look and playmat choices live on the settings page of the main menu (ui-menu.js) and in the game menu

  let lastG=null;
  function deco(){
    if(G!==lastG){lastG=G;zp=null}
    const g=$('.game'),me=ME();g.classList.add('tw');g.classList.toggle('myturn',G.active===HU);
    foeExtras();
    if(!NET.spec){const ph=$('.game>header .ph'),a=G.players[G.active];if(ph&&a){const L=stops(rs(a)),M=[[0,1,2],[3],[4],[5],[6]];ph.querySelectorAll('li').forEach((li,j)=>{if(M[j]?.some(k=>L.includes(k))){li.classList.add('tstop1');li.insertAdjacentHTML('beforeend','<i class="tstop" role="img" aria-label="Stop set"></i>')}})}
      $('.game .band>.act>.alt')?.insertAdjacentHTML('beforeend',autoBtn())}
    // "Moment!" window: the bar that runs out sits right above the button
    if((U.wait==='moment'||U.wait==='stack'&&$('.game .det .mwbar'))&&!$('.game .band>.act .mwbar'))$('.game .band>.act')?.insertAdjacentHTML('afterbegin',mwBar())
    {const a=G.players[G.active],h=$('.game>header h1');if(a&&h)h.insertAdjacentHTML('afterend',`<span class="tturn" style="--sc:${colOf(a)[1]}">${sym(a)}${a.i===HU?'Your turn':esc(a.name)+'’s turn'}</span>`)}
    // your battlefield: quiet headings with the number of cards
    for(const z of document.querySelectorAll('.game .fld .zn')){const n=[...z.querySelectorAll(':scope>div .c')].reduce((t,c)=>t+(+(c.querySelector('.q')?.textContent.slice(1))||1),0),b=z.querySelector('h3 b');if(b)b.textContent+=` · ${n}`}
    {const r=$('.game .fld .r1');if(r&&r.children.length)r.insertAdjacentHTML('beforebegin','<h3 class="tlbl tcr">Creatures</h3>')}
    const st=$('.game .st');st?.insertAdjacentHTML('beforebegin',marks(me)+mana(me));
    // the detail area at rest stays empty: what happened is in the log line
    $('.game .det #ev')?.remove();
    $('.game .det .neu')?.remove();
    // right of your battlefield only while something waits: a decision (with notes) and the stack; otherwise the field takes the whole width
    {const det=$('.game .det'),hv=$('#hov');if(hv)g.append(hv);
      const keep=!!det&&(g.classList.contains('must')||!!det.querySelector(':scope>.bad')),sp=stackPanel(keep&&!!det.querySelector('[data-st]'));
      det?.classList.toggle('thide',!keep);g.classList.toggle('trp',keep||!!sp);
      if(keep||sp){g.insertAdjacentHTML('beforeend',`<div class="tside">${sp}</div>`);if(keep)$('.game .tside').prepend(det)}
      // a choice between options (modes, piles, cards to pick): the decision gets the room, the stack shrinks
      det?.classList.toggle('tfull',keep&&!!det.querySelector('.opt,.g'))}
    // online: what is on the stack right now and how long until it resolves, the same for every player
    {const it=G.net&&G.stack.at(-1),sk=$('.game section.tstk .tlh');if(it&&sk&&U.wait!=='moment'&&(U.mwEnd||0)>Date.now()&&!$('.game .tbar')){const r=stRow(it);sk.insertAdjacentHTML('afterend',`<div class="tbar" role="status"><span><b lang="en">${esc(r.c.n)}</b> <span class="dim">${esc(r.p?.name||'')} ${it.trig?(it.ab?'activates':'triggers'):'casts'}${G.stack.length>1?` · ${G.stack.length} on the stack`:''} · resolves when the bar runs out</span></span>${mwBar()}</div>`)}}
    g.style.setProperty('--msc',colOf(me)[1]);
    g.insertAdjacentHTML('beforeend',ticker()+pinned()+drawer());
    $('.game .band>.act')?.insertAdjacentHTML('afterbegin',order());
    // what you can still do this turn stays visible at the end of the log line
    {const nx=$('.game .det.thide .nxh');if(nx)$('.game .ttk')?.append(nx)}
    // a hand card's menu offers the large details
    {const w=U.sel!=null&&!U.mode&&where(U.sel),r=w&&w.z==='hand'&&U.tdet!==U.sel&&$('#pop .row');if(r)r.insertAdjacentHTML('beforeend',`<button class="b" data-a="tdet">Details</button>`)}
    // top card of the library: only to look at -> it lies face up on the library pile; playable from there -> it shares the commander column
    {const cz=$('.game .cz'),t=me.lib[0],c=t&&cz?.querySelector(`.c[data-id="${t.id}"]`);if(c){c.nextElementSibling?.tagName==='SPAN'&&c.nextElementSibling.remove();if(stat(me,'tp').length&&topOk(me,t)){const pl=$('.game .piles .pile.zlib');if(pl){const w=document.createElement('div');w.className='ptopw';const lb=pl.querySelector('span')?.offsetHeight||19,hh=pl.offsetHeight-lb-2;w.style.cssText=`left:${pl.offsetLeft}px;top:${pl.offsetTop}px;width:${pl.offsetWidth}px;height:${hh}px`;c.style.setProperty('--w',Math.min(pl.offsetWidth,hh/1.3934)+'px');w.insertAdjacentHTML('beforeend',`<b class="ptc">${me.lib.length}</b>`);c.title+=' (top of your library, you may play it)';w.append(c);pl.after(w)}else c.remove()}else c.remove()}}
    {const L=[...document.querySelectorAll('.game .det .sr[data-st]')];if(L.length>1){for(const e of L.slice(1))e.remove();const h=$('.game .det h2');if(h&&h.textContent==='Order')h.textContent='Top of the stack'}}
    fitAll();fieldSize();fan();foeSize();arrows();place();matMenu();ovPos();
    if(zp!=null)zoom()}
  // arrows on the wide table: none into the detail area or the stack panel (they would cross the side panels);
  // an effect on you marks your life instead of drawing an arrow down to it
  const arrows0=arrows;
  arrows=function(){
    if(!on())return arrows0();
    // a creature attacking you: a short arrow from it down to the top edge of your battlefield
    const all=AR.A,atk=r=>r.b?.pl===HU&&r.a?.id!=null&&G.cb?.atks.some(a=>a.id===r.a.id),me=all.filter(r=>r.b?.pl===HU&&!r.a?.st&&!atk(r));
    AR.A=all.filter(r=>r.b?.st==null&&!(r.b?.pl===HU)).map(r=>r.b?.pl!=null&&G.cb?.atks.some(a=>a.id===r.a?.id)?{...r,lo:1}:r).concat(all.filter(atk).map(r=>({...r,b:{me:1}})));
    try{arrows0()}finally{AR.A=all}
    // every attacker names whom it attacks
    for(const e of document.querySelectorAll('.game .tdef'))e.remove();
    for(const a of G.cb?.atks||[]){const c=elOf({id:a.id}),e=c?.classList.contains('c')&&(c.closest('.slot')||c),d=G.players[a.def];if(!e||!d)continue;
      const w=a.pw!=null&&byId(a.pw);e.insertAdjacentHTML('beforeend',`<span class="tdef${a.def===HU?' you':''}">→ ${w?esc(card(w).n):a.def===HU?'You':esc(d.name)}</span>`)}
    // the card the shown stack entry comes from gets a thin outline instead of an arrow into the side panels
    for(const e of document.querySelectorAll('.c.tsrc'))e.classList.remove('tsrc');
    {const it=U.hst!=null&&G.stack.find(s=>s.id===U.hst)||G.stack.at(-1);const e=it&&byId(it.c.id)&&elOf({id:it.c.id});if(e&&e.classList.contains('c'))e.classList.add('tsrc')}const l=$('#life');if(!l)return;l.querySelector('.thl')?.remove();l.classList.toggle('thit',me.length>0);
    if(me.length){const c=me[0].c;l.style.setProperty('--hc',isDark()?{[RED]:'#ff8a66',[GRN]:'#5fd3bd',[GLD]:'#f0c04a',[GRY]:'#a9bcb6'}[c]||c:c);
      l.insertAdjacentHTML('beforeend',`<span class="thl">${esc([...new Set(me.map(r=>r.l).filter(Boolean))].join(' · ')||'targets you')}</span>`)}else l.style.removeProperty('--hc')};
  const render1=render;
  render=function(){try{look()}catch(e){console.error(e)}try{syncStops()}catch(e){console.error(e)}render1();try{if(on())deco();else{zp=null}}catch(e){console.error(e)}};
  WQ.addEventListener('change',()=>render());
  let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{look();if(on())ovPos()},100)});look();
  return{on,matControls}
})();
