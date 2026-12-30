// ---------- Table layout for wide screens ----------
// Inserted by the build at /*TABLE*/ in ui.js, before /*PLUS*/. It wraps render(): after the normal table is drawn it adds,
// on wide screens only, a side panel (stack and a log with card pictures), the floating mana and the player markers,
// graveyard and exile buttons on every opponent, a "taking turn" label, a large view of an opponent's board on hover,
// and the playmat. It changes no game state: every button it adds uses an existing handler (data-a), so solo and
// online play, undo and drag and drop work unchanged. Narrow screens keep the normal table.
const TABLE=(()=>{
  const WQ=matchMedia('(min-width:1100px) and (min-height:640px)'),HQ=matchMedia('(hover:hover)');
  const MATS=[['teal','Teal glass'],['night','Night sky'],['ember','Ember'],['forest','Forest'],['slate','Slate'],['grove','Grove (painted)'],['suncourt','Sun court (painted)'],['own','Own picture']];
  const SCENES=['grove','suncourt'];   // painted: the panels let the picture through (data-scene in ui-table.css)
  const on=()=>WQ.matches&&U.view==='game'&&!!G&&!!$('.game');
  const TB=(a,t,x='')=>`<button type="button" class="tb" data-a="${a}" ${x}>${t}</button>`;
  const ch=(t,x='',tt='')=>`<span class="tch${x?' '+x:''}"${tt?` title="${esc(tt)}"`:''}>${t}</span>`;
  const topChip=p=>topShown(p)&&p.lib[0]&&p.lib[0].k!==HIDK?[ch('Top: '+esc(card(p.lib[0]).n),'','This player plays with the top card of their library revealed')]:[];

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
    for(const p of G.players){for(const z of['bf','gy','ex','cmd','ph'])for(const i of p[z]||[])add(i);if(p.i===HU)for(const i of p.hand)add(i)}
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
  const colAt=r=>{const k=S.tcol?.[r];return COLS[Number.isInteger(k)&&COLS[k]?k:r%COLS.length]},colOf=p=>colAt(rs(p)); // r = seat counted from mine
  const symAt=r=>{const c=colAt(r);return`<i class="tsy tsy-${c[2]}" style="--sc:${c[1]}" aria-hidden="true"></i>`},sym=p=>symAt(rs(p));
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
  let cov=false; // the pointer is on a card outside the board view
  function pinned(){let id=U.tpin??null,own=0;
    if(id==null&&U.sel!=null&&!U.mode){const w=where(U.sel);if(w&&(w.z!=='hand'||U.tdet===U.sel)){id=U.sel;own=w.z==='hand'}}
    const i=id!=null&&cOf(id);if(!i){U.tpin=null;return''}
    return`<aside id="tpin" class="tov" aria-label="Card details, pinned"><div class="tovh"><span class="tch tpl">Pinned</span>${TB('tunpin','✕','aria-label="Close the details"')}</div>${cinfo(i,own?{pay:1}:{})}</aside>`}
  function ovPos(){const f=$('.game .fld');if(!f)return;const r=f.getBoundingClientRect(),z=+tz(),w=Math.min(860*z,Math.max(r.width*.68,Math.min(640*z,r.width-24))),d=U.tlog?Math.min(480*z,innerWidth*.4):0,R=Math.min(r.right,innerWidth-d)-12,st=document.documentElement.style;
    st.setProperty('--ovx',(R-w)+'px');st.setProperty('--ovy',(r.top+12)+'px');st.setProperty('--ovw',w+'px');st.setProperty('--ovh',Math.max(200,r.height-24)+'px');st.setProperty('--dwb',Math.max(0,innerHeight-r.bottom)+'px')}
  Object.assign(H,{tlog(){U.tlog=!U.tlog;render()},tpin(d){const id=+d.id;U.tpin=U.tpin===id?null:id;render()},
    tunpin(){U.tpin=U.tdet=null;U.sel=null;render()},tdet(){U.tdet=U.sel;render()}});
  for(const a of['tlog','tswap','tpin','tunpin','tdet','tbig','tstops','tstg','tstc','tsfg','tmom','tpriority','thov'])NETVIEW.add(a);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&on()&&(U.tpin!=null||U.tlog)){U.tpin=null;U.tlog=false;render()}},true);
  // hand cards show their details on hover only when that is switched on (S.hhov: menu or key H); a card name in the log always does
  app.addEventListener('mouseover',e=>{if(!on())return;const h=$('#hov');if(!h)return;
    if(!S.hhov&&e.target.closest?.('.hand .c')){h.innerHTML='';h.className='';U.hc=null;return}
    const n=e.target.closest?.('.tcn[data-id],.tlr[data-id]'),i=n&&cOf(+n.dataset.id);if(!i)return;U.hc=-2;h.innerHTML=cinfo(i);h.className='on';fitInfo(h)});
  // after the listener in ui-commands.js that fills it. The details and the large view of an opponent's board never cover each other:
  // pointing at a card on the table hides the board view, pointing at a card inside the board view shows the details beside it
  app.addEventListener('mouseover',e=>{const h=$('#hov'),z=$('#tzm'),in_=!!z?.contains(e.target);if(!h)return;cov=h.className==='on'&&!in_;h.toggleAttribute('data-side',in_);z?.classList.toggle('cov',cov);if(h.className==='on')fitInfo(h)});
  if(typeof MutationObserver!=='undefined')new MutationObserver(L=>{for(const m of L)for(const e of m.addedNodes)if(e.classList?.contains('full'))fitInfo(e)}).observe(document.body,{childList:true}); // a long press on a phone

  // ---- turn order and stops in one small table: a row per player, starting with the player taking the turn, a column per phase.
  // Click a cell to set or remove a stop, or a phase name to set it for all opponents. Spectators see the turn order only.
  function order(){const n=G.players.length,a=Math.max(0,G.active??0),pr=actor()?.p,spec=!!(NET.srv&&NET.spec),k0=phaseNow(),L=G.players.map((_,k)=>G.players[(a+k)%n]).filter(p=>!p.dead);
    const row=p=>{const me=isMe(p.i),t=p.i===G.active,w=rs(p),nm=me?'You':esc(p.name),on=spec?[]:stops(w),now=t?HIT[k0]||[k0]:[];
      return`<div class="tsr0${t?' on':''}${pr===p.i?' prio':''}" role="row" style="--sc:${colOf(p)[1]}"><span class="tsn" role="rowheader" title="${nm}${t?': taking turn':''}${pr===p.i?': has to act':''}${me&&U.hold?' · paused':''}">${sym(p)}<span>${nm}</span></span>${spec?'':PH7.map((h,k)=>{const ok=okK(w,k),x=on.includes(k),whose=me?'your turn':nm+'’s turn';
        return`<button type="button" class="tsc${x?' on':''}${now.includes(k)?' now':''}" data-a="tstg" data-r="${w}" data-k="${k}"${ok?'':' disabled'} aria-pressed="${x}" aria-label="${h}, ${whose}" title="${h}, ${whose}${ok?x?': the game stops here. Click to remove':': click to stop here':': no stop needed, the game waits for you here'}"></button>`}).join('')}</div>`};
    return`<div class="tsg${spec?' spec':''}" role="table" aria-label="Turn order and stops">${spec?'':`<div class="tsr0 hd0" role="row"><span class="tsn">Stops</span>${PH7.map((h,k)=>`<button type="button" data-a="tstc" data-k="${k}" title="${h}: set or remove the stop for all opponents" aria-label="${h}: stop for all opponents">${PS[k]}</button>`).join('')}</div>`}${L.map(row).join('')}${spec?'':fightStops()}</div>`}

  // stops for one combat: they go when it ends, so they can also be set before it (G.cstop, bits see priority.js)
  const FS=[[1,'Before blocks','Pre-block'],[2,'Before damage','Pre-damage'],[4,'After damage','After']];
  function fightStops(){if(!G||G.over||NET.spec||!ME()||ME().dead)return'';const c=G.cstop?.[HU]||0,t=stopNow(),now=G.cb&&t?.cs||0;
    return`<div class="tsf" role="group" aria-label="Stops in ${G.cb?'this':'the next'} combat"><span>${G.cb?'This':'Next'} combat only</span>${FS.map(([b,l,s])=>`<button type="button" class="tsfb${c&b?' on':''}${now===b?' now':''}" data-a="tsfg" data-k="${b}" aria-pressed="${!!(c&b)}" aria-label="${l}" title="${l}: ${c&b?'the game stops here for you. Click to remove':'click to stop here in '+(G.cb?'this':'the next')+' combat'}"><i class="tsc${c&b?' on':''}"></i><b class="lg">${l}</b><b class="sh">${s}</b></button>`).join('')}</div>`}
  H.tsfg=d=>{const b=+d.k;if([1,2,4].includes(b))cmd('stops',{c:(G.cstop?.[HU]||0)^b})};

  // ---- stops: phases where the game halts for you (solo and online), chosen for your own turn and for the opponents' turns
  // per seat (counted from you, like the seat colours) and per phase of that player's turn. They are kept in this browser
  // (S.tstop7) and sent to the game as the command 'stops' (G.stops[you] = bits per seat), so the engine halts there:
  // Untap/Upkeep after the untap and the upkeep triggers, Draw after the draw, Main 1 at its end (before combat), Combat after
  // attackers are declared, Main 2 at its end, End in the end step. On your own turn the game waits in your main phases anyway,
  // so there only Untap, Upkeep and End. "Moment!" (S.tmom seconds): a window to halt someone else's triggered ability.
  const PH7=['Untap','Upkeep','Draw','Main 1','Combat','Main 2','End'],PS=['Unt','Upk','Drw','M1','Cbt','M2','End'],okK=(w,k)=>w===0?[0,1,6].includes(k):k>=0&&k<7,HIT={1:[0,1]},MOM=[0,2,3,5,8];
  const phaseNow=()=>stepNow().k;
  const stops=w=>{const L=S.tstop7?.[w];return Array.isArray(L)?L.filter(k=>okK(w,k)):[]};
  const momS=()=>MOM.includes(+S.tmom)?+S.tmom:0;
  // the game learns your stops and Moment! seconds whenever they differ from what it has
  function syncStops(){if(!G||G.over||G.net&&(!NET.srv||NET.spec||NET.wait)||U.view!=='game')return;const me=ME();if(!me||me.dead||me.ai)return;
    const b={};for(const p of G.players){const v=stops(rs(p)).reduce((s,k)=>s|1<<k,0);if(v)b[p.i]=v}
    const m=momS(),full=!!S.fullPriority,key=JSON.stringify([b,m,full]);if(JSON.stringify([G.stops?.[HU]||{},+G.mom?.[HU]||0,!!G.fullPriority?.[HU]])===key||U.tstk===key&&G.net)return;
    U.tstk=key;cmd('stops',{b,m,full})}
  // how the game asks you, next to each other: priority, the "Moment!" window, auto-pass (solo: online Smart priority passes on the server)
  function modes(){if(NET.spec||G.over)return'';const m=momS(),full=!!S.fullPriority,t=(a,on,l,v,tt)=>`<button type="button" class="tmd${on?' on':''}" data-a="${a}" aria-pressed="${!!on}" title="${tt}"><span>${l}</span><b>${v}</b></button>`;
    return`<div class="tmds" role="group" aria-label="How the game asks you">${t('tpriority',full,'Priority',full?'Manual':'Smart',full?'Manual: the game asks you every time you get priority. Click for Smart':'Smart: the game asks you only when you can respond. Click for Manual')}${t('tmom',m,'Moment!',m?m+' s':'Off','Moment!: when someone else’s triggered ability goes on the stack, you get this many seconds to respond. Click to change')}${G.net?'':t('tauto',U.tauto,'Auto-pass',U.tauto?'On':'Off','Pass automatically whenever you need not decide anything; stops still halt')}${on()?'':t('tstops',U.tstops,'Stops',U.tstops?'Hide':'Set','Phases where the game halts for you')}</div>${on()?'':U.tstops?`<div class="tstp">${order()}</div>`:G.cb?`<div class="tstp">${fightStops()}</div>`:''}`}
  H.tstops=()=>{U.tstops=!U.tstops;U.more=0;render()};
  const setStops=F=>{const o=S.tstop7&&typeof S.tstop7==='object'&&!Array.isArray(S.tstop7)?{...S.tstop7}:{};for(const[w,k,v]of F){const L=new Set(o[w]?stops(w):[]);v?L.add(k):L.delete(k);o[w]=[...L].sort()}S.tstop7=o;save();render()};
  H.tstg=d=>{const w=+d.r,k=+d.k;if(w>=0&&w<G.players.length&&okK(w,k))setStops([[w,k,!stops(w).includes(k)]])};
  H.tstc=d=>{const k=+d.k,W=G.players.filter(p=>p.i!==HU&&!p.dead).map(rs);if(k>=0&&k<7)setStops(W.map(w=>[w,k,!W.every(x=>stops(x).includes(k))]))};
  // arrangement of the table on wide screens, chosen in the game menu (S.tview, see the end of ui-table.css)
  const VIEWS=[['panels','Legacy design'],['rail','Opponents on the left'],['open','Open table']],view=()=>VIEWS.some(v=>v[0]===S.tview)?S.tview:'panels';
  H.tmom=()=>{S.tmom=MOM[(MOM.indexOf(momS())+1)%MOM.length];save();render()};
  H.thov=()=>{S.hhov=!S.hhov;U.hc=null;save();render();rehover();PLUS.toast('Hand card details on hover: '+(S.hhov?'on':'off'))};
  H.tpriority=()=>{S.fullPriority=!S.fullPriority;save();render()};
  H.tauto=()=>{U.tauto=!U.tauto;render();if(U.tauto&&!U.wait)return;if(U.tauto&&['step','stack','moment'].includes(U.wait))go()};


  // ---- the stack: spells, copies and triggered abilities on it (top first), then your own effects that wait to be done
  function stackPanel(skip){
    const T=NET.spec?[]:ME().tr||[],S0=[...G.stack].reverse().slice(skip?1:0);if(!S0.length&&!T.length)return'';
    // one compact line per entry; equal entries next to each other are counted instead of repeated
    const G0=[];for(const it of S0){const r=stRow(it),k=[it.p,it.c.k,kind(it),r.w].join('|'),l=G0.at(-1);if(l&&l.k===k)l.n++;else G0.push({k,it,r,n:1})}
    const R=G0.map(({it,r,n},x)=>`<div class="tsr${x?'':' top'}${r.lost?' lost':''}" style="--sc:${colOf(G.players[it.p])[1]}" data-sid="${it.id}"><span class="tth">${cardEl(it.c,{a:'noop'})}</span><span><b>${esc(r.c.n)}${n>1?` <em>×${n}</em>`:''}</b><small>${G.players[it.p]?sym(G.players[it.p]):''}${kind(it)} · ${r.mine?'You':esc(r.p?.name||'')}</small><i>${esc(r.w)}</i></span></div>`);
    const W=T.map(t=>`<div class="tsr me wt"><span class="tth">${cardEl({...t.src,id:-9-t.id},{a:'noop'})}</span><span><b>${esc(t.n)}${t.k>1?' ×'+t.k:''}</b><small>Your ability, waiting</small><i>${esc(cap(fxTn(t.f,tnum(t))||'Effect'))}</i></span></div>`);
    return`<section class="tstk${S0.length+T.length>2?' big':''}" aria-label="Stack"><div class="tlh"><b>${skip?'Below on the stack':'Stack'}${S0.length>1?' · '+S0.length:''}</b><span class="dim">${skip?'':'top resolves first'}</span></div>${R.join('')}${W.length?`<p class="tlp">Waiting for you</p>${W.join('')}`:''}</section>`}
  const kind=it=>it.trig?(it.ab?'Activated ability':'Triggered ability'):it.copy?'Copy':card(it.c).perm?'Permanent spell':'Spell';
  // pointer on a stack entry: the detail area shows that entry large, and only its arrows are drawn
  function stackInfo(it){const r=stRow(it),i=cOf(it.c.id)||it.c;
    return`<p class="dim">${kind(it)} · ${r.mine?'yours':esc(r.p?.name||'')}${G.stack.at(-1)===it?' · resolves next':''}</p><p class="big">${esc(r.w)}</p>`+cinfo(i)}
  app.addEventListener('mouseover',e=>{if(!on()||U.view!=='game')return;const r=e.target.closest?.('.tsr[data-sid]'),sid=r?+r.dataset.sid:null;
    if(sid!==(U.hst??null)){U.hst=sid;try{AR=rel();arrows()}catch(x){}}
    if(sid==null)return;const it=G.stack.find(s=>s.id===sid),h=$('#hov');if(!it||!h)return;U.hc=-1;h.innerHTML=stackInfo(it);h.className='on';fitInfo(h)});

  // ---- mana pool and player markers (both open the existing stats pop-up, where they can be changed)
  function mana(p){const K=[...new Set(['W','U','B','R','G','C',...Object.keys(p.pool).filter(k=>p.pool[k]>0)])],t=K.reduce((a,k)=>a+(p.pool[k]||0),0);
    return`<button class="tm" data-a="pl" data-p="${HU}" aria-label="Floating mana: ${t}. Open to change">${K.map(k=>`<span class="${p.pool[k]>0?'':'z'}">${pips(k)}<b>${p.pool[k]||0}</b></span>`).join('')}</button>`}
  function marks(p){const cd=cdOf(p),R=[ch(`Hand ${p.hand.length}`),ch(`Mana ${avail(p)}`,'','Mana you can still produce')];
    for(const x of cdList(p))R.push(ch(`${esc(x.name)} ${x.n}/21`,'bad','Commander damage from this commander'));
    if(p.pm?.poison)R.push(ch(`☠ ${p.pm.poison}/10`,'bad','Poison counters'));
    if(p.pm?.energy)R.push(ch(`⚡ ${p.pm.energy}`,'','Energy'));
    if(p.pm?.experience)R.push(ch(`XP ${p.pm.experience}`,'','Experience'));
    if(p.ring)R.push(ch(`Ring ${p.ring}/4`));
    for(const[x,y]of stateMarks(p))R.push(ch(x,'',cap(y)));
    if(G.mon===HU)R.push(ch('♛ Monarch'));if(G.ini===HU)R.push(ch('Initiative'));
    for(const i of p.em||[])R.push(ch(esc(card(i).n),'',descr(card(i)).join(' · ')));
    return`<button class="tk" data-a="pl" data-p="${HU}" aria-label="Your markers. Open to change">${R.join('')}</button>`}

  // ---- opponents: piles, "taking turn", and a large view of the board while the pointer is on it
  // header: name and seat symbol large, life large; below it chips for hand, mana, library, graveyard, exile and markers;
  // the lands as a short list right of the cards: one small icon per land, turned when tapped
  function foeChips(p){const cd=cdOf(p),tcd=cdBy(p),R=[ch(`Hand ${p.hand.length}`),ch(`Mana ${avail(p)}`,'','Mana this player can still produce'),ch(`Library ${p.lib.length}`),...topChip(p),
      TB('zone',`Grave ${p.gy.length}`,`data-p="${p.i}" data-z="gy"`),TB('zone',`Exile ${p.ex.length}`,`data-p="${p.i}" data-z="ex"`),...(p.ph?.length?[TB('zone',`Phased out ${p.ph.length}`,`data-p="${p.i}" data-z="ph"`)]:[])];
    for(const[x,y]of stateMarks(p))R.push(ch(x,'',cap(y)));
    if(G.mon===p.i)R.push(ch('♛ Monarch'));if(G.ini===p.i)R.push(ch('Initiative'));if(p.dg)R.push(ch(esc(DGN[p.dg.d].R[p.dg.r][0])));
    if(p.pm?.poison)R.push(ch(`☠ ${p.pm.poison}/10`,'bad','Poison counters'));if(p.pm?.energy)R.push(ch(`⚡ ${p.pm.energy}`,'','Energy'));if(p.pm?.experience)R.push(ch(`XP ${p.pm.experience}`,'','Experience'));
    if(cd)R.push(ch(`Cmdr. ${cd}/21`,'','Commander damage taken. '+cdTip(p)));if(tcd)R.push(ch(`${tcd}/21 to you`,'bad','Commander damage this player dealt to you'));
    return`<div class="tfch">${R.join('')}${p.i===shown()?'':swapB(p)}</div>`}
  function landList(p){const L=p.bf.filter(i=>card(i).land&&!card(i).cr);if(!L.length)return'<div class="tlnd"><span class="tlbl">No lands</span></div>';
    const M=new Map();for(const i of L){const n=card(i).n,g=M.get(n)||{i,n,k:kcol(card(i)),t:0,a:0};g.a++;if(i.tap)g.t++;M.set(n,g)}
    const R=[...M.values()].sort((a,b)=>b.a-a.a||a.n.localeCompare(b.n)),up=L.filter(i=>!i.tap).length;
    return`<div class="tlnd${R.length>5?' two':''}" role="group" aria-label="Lands"><span class="tlbl">Lands · ${L.length}<span> · ${up} untapped</span></span>${R.map(g=>{const sh=Math.min(g.a,6);
      return`<button type="button" class="tlr" data-a="tpin" data-id="${g.i.id}" title="${esc(g.n)}: ${g.a}${g.t?`, ${g.t} tapped`:', all untapped'}"><span>${esc(g.n)}</span><i class="tli" aria-hidden="true">${Array.from({length:sh},(_,k)=>`<i class="k${g.k}${k>=sh-Math.min(g.t,sh)?' tp':''}"></i>`).join('')}</i>${g.a>6?`<b>+${g.a-6}</b>`:''}</button>`}).join('')}</div>`}
  function foeExtras(){
    {const x=harmOf(),e=x?.c?.id>0&&elOf({id:x.c.id});if(e&&e.classList.contains('c'))e.classList.add('hsrc')}
    for(const e of document.querySelectorAll('.game .foe[data-pl]')){const p=G.players[+e.dataset.pl];if(!p)continue;
      e.style.setProperty('--sc',colOf(p)[1]);const hb=e.querySelector('.hd b');hb?.insertAdjacentHTML('afterbegin',sym(p));
      if(G.active===p.i&&!p.dead)hb?.insertAdjacentHTML('afterend','<span class="trn">Turn</span>');
      if(p.dead)continue;
      e.querySelector('.hd strong')?.insertAdjacentHTML('beforebegin',castBox(p));
      e.querySelector('.hd')?.insertAdjacentHTML('afterend',foeChips(p));
      const fc=e.querySelector('.fc');if(!fc)continue;fc.querySelector('.ti[data-a="lands"]')?.remove();
      const w=document.createElement('div');w.className='tfr';fc.before(w);w.append(fc);w.insertAdjacentHTML('beforeend',landList(p))}}
  // ---- which board is in the large area: yours, or an opponent's (small ⇄ button in every panel). Yours then takes that panel.
  // While you have to pick something on your own board, yours comes back by itself, and the other one returns afterwards.
  let big1=null;
  const needOwn=()=>{const M=U.mode,P=G.prompts[0];if(P&&(P.h??HU)===HU&&P.t!=='disc')return true;if(!M||M.k==='tgt')return false;
    return!(M.k==='pk'&&(M.sp.z!=='bf'||M.sp.L.some(i=>i.c!==HU)))};
  const shown=()=>big1!=null&&U.view==='game'&&on()&&G.players[big1]&&big1!==HU&&!G.players[big1].dead&&!needOwn()?big1:HU;
  H.tswap=d=>{const p=+d.p;big1=p===HU||p===big1?null:p;clearTimeout(zt);zp=null;$('#tzm')?.remove();U.sel=null;U.tpin=null;render()};
  const swapB=p=>needOwn()?'':TB('tswap','⇄',`data-p="${p.i}" title="${p.i===HU?'Your board back into the large area':`Show ${esc(p.name)}’s board in the large area`}" aria-label="${p.i===HU?'Show your board large':`Show ${esc(p.name)}’s board large`}"`);
  function bigHead(){const s=shown(),f=$('.game .fld');if(!f)return;const p=G.players[s];f.style.setProperty('--msc',colOf(p)[1]);f.classList.toggle('turn',G.active===s);if(s===HU)return;
    f.insertAdjacentHTML('afterbegin',`<div class="tbigh" data-pl="${s}" style="--sc:${colOf(p)[1]}"><button class="hd" data-a="pl" data-p="${s}"><b>${sym(p)}${esc(p.name)}</b>${G.active===s?'<span class="trn">Turn</span>':''}<strong>${p.life}</strong></button>${foeChips(p)}${castBox(p)}${TB('tswap','⇄ Your board',`data-p="${HU}" title="Your board back into the large area"`)}</div>`)}
  let zp=null,zt=0;
  function big(p){
    const L=p.bf.filter(i=>card(i).land&&!card(i).cr),C=p.bf.filter(i=>card(i).cr).sort((a,b)=>val(b)-val(a)),cd=cdOf(p),tcd=cdBy(p);
    const sec=(t,h)=>h?`<section><h3>${t}</h3><div class="tzr">${h}</div></section>`:'';
    const R=[ch(`${p.hand.length} in hand`),ch(`Library ${p.lib.length}`),...topChip(p),ch(`${avail(p)} mana open`)];
    if(p.pm?.poison)R.push(ch(`☠ ${p.pm.poison}/10 poison`,'bad'));if(p.pm?.energy)R.push(ch(`⚡ ${p.pm.energy} energy`));if(p.pm?.experience)R.push(ch(`XP ${p.pm.experience}`));
    for(const[x,y]of stateMarks(p))R.push(ch(x,'',cap(y)));
    if(G.mon===p.i)R.push(ch('♛ Monarch'));if(G.ini===p.i)R.push(ch('Initiative'));if(cd)R.push(ch(`${cd}/21 commander damage taken`));if(tcd)R.push(ch(`${tcd}/21 commander damage to you`,'bad'));
    const pool=Object.entries(p.pool||{}).filter(x=>x[1]>0);if(pool.length)R.push(ch(pool.map(([k,n])=>pips(k)+n).join(' '),'','Floating mana'));
    const gy=[...p.gy].reverse();
    return`<div class="tzh"><b>${p.i===HU?'You':esc(p.name)}</b>${G.active===p.i?'<span class="trn">Taking turn</span>':''}<span class="dim">Point at a card to read it</span><strong>${p.dead?'†':p.life}</strong></div><div class="tzc">${R.join('')}</div><div class="tzs">
      ${sec('Command zone',p.cmd.map(i=>cardEl(i)+taxT(p,i)).join(''))}${sec('Creatures',groups(C).map(bfCard).join(''))}${zones(p).map(z=>sec(esc(z.n),groups(z.L).map(bfCard).join(''))).join('')}${sec(`Lands (${L.length})`,groups(L).map(bfCard).join(''))}
      <section><h3>Graveyard and exile</h3><div class="tzr">${gy.slice(0,8).map(i=>cardEl(i)).join('')||'<span class="dim">Graveyard empty</span>'}${gy.length>8?`<span class="dim">and ${gy.length-8} more</span>`:''}</div><div class="row">${TB('zone',`Whole graveyard (${p.gy.length})`,`data-p="${p.i}" data-z="gy"`)}${TB('zone',`Exile (${p.ex.length})`,`data-p="${p.i}" data-z="ex"`)}</div></section></div>`}
  function zoom(){
    $('#tzm')?.remove();const p=zp!=null&&G.players[zp],f=$('.game .fld');if(!p||p.dead||!f||!on()||U.dlg||$('#tpin')){if(U.dlg||$('#tpin'))zp=null;return}
    const r=f.getBoundingClientRect(),e=document.createElement('div');e.id='tzm';e.className='tzm'+(cov?' cov':'');e.setAttribute('role','region');e.setAttribute('aria-label',`Board of ${p.name}`);
    e.style.left=r.left+'px';e.style.top=r.top+'px';const z=+tz(),free=Math.min(r.width,innerWidth-r.left-Math.max(440*z,innerWidth*.3)),R=document.documentElement.style;
    const size=(w,h)=>{e.style.width=w/z+'px';e.style.maxHeight=h/z+'px'},fit=(a,b)=>{for(let q=a;q>=b;q-=5){e.style.setProperty('--tw',q+'px');if(!over(e))return true}};
    e.style.left=r.left/z+'px';e.style.top=r.top/z+'px';e.innerHTML=big(p);app.append(e);size(Math.min(free,1000*z),r.height);
    // a big board: smaller cards, then the whole free width, then down over the hand, but never over the buttons
    if(!fit(96,61)){size(free,r.height);if(!fit(96,61)){const a=$('.game .band>.act')?.getBoundingClientRect(),m=a&&a.left>r.left+300?a.left-r.left-8:free;size(Math.min(free,m),innerHeight-r.top-12);if(!fit(96,16))e.classList.add('mini')}}
    const b=e.getBoundingClientRect();R.setProperty('--szx',b.right+8+'px');R.setProperty('--szw',innerWidth-b.right-20+'px')}
  const openZ=i=>{clearTimeout(zt);if(zp===i&&$('#tzm'))return;zt=setTimeout(()=>{zp=i;zoom()},zp==null?160:380)};
  H.tbig=d=>{clearTimeout(zt);if(U.tpin!=null){U.tpin=null;render()}const i=+d.p;zp=zp===i&&$('#tzm')?null:i;zoom()};
  const closeZ=(d=260)=>{clearTimeout(zt);zt=setTimeout(()=>{zp=null;$('#tzm')?.remove()},d)};
  app.addEventListener('mouseover',e=>{if(!on()||!HQ.matches)return;if(e.target.closest('#tzm')){clearTimeout(zt);return}
    const f=e.target.closest('.foe[data-pl]');
    if(f&&e.target.closest('.c[data-id],.tlr,.tcn')){clearTimeout(zt);if(zp!==+f.dataset.pl){zp=null;$('#tzm')?.remove()}return} // a card shows its own details
    if($('#tpin')){clearTimeout(zt);return}
    if(f&&+f.dataset.pl===HU){if(zp!==HU)closeZ(0);return} // your own small panel: only its +N button opens it, or it would cover the board you just switched to
    if(f&&!document.body.classList.contains('dragging'))openZ(+f.dataset.pl);else if(zp!=null||zt)closeZ(e.target.matches('.game,.foes')?260:0)}); // the short delay lets the pointer cross the gap between board and view
  app.addEventListener('mouseleave',()=>closeZ(0));
  addEventListener('keydown',e=>{if(e.key==='Escape'&&zp!=null){closeZ(0)}},true);
  app.addEventListener('pointerdown',e=>{if(zp!=null&&!e.target.closest('#tzm,.foe'))closeZ(0)});

  // nothing on the table scrolls: what does not fit gets smaller, and only then shorter
  const over=e=>e.scrollHeight>e.clientHeight+1;
  // the panel on the right: the card on the stack (smaller text first, then without its card text, after a smaller picture; pointing at it shows
  // everything), any other decision (smaller), and the entries below it (one line each, then "+N")
  function fitStack(){const d=$('.game .tside .det'),x=d?.querySelector('.sone'),k=$('.game .tside .tstk');
    const bad=()=>d&&over(d)||k&&k.clientHeight&&over(k);
    if(!bad())return;k?.classList.add('mini');if(!bad())return;
    if(x)for(const p of['28%','23%','19%']){x.style.setProperty('--pw',p);if(!bad())return}
    if(x)for(const[f,t]of[[.92,1],[.85,1],[.78,1],[.72,1],[1,0],[.85,0],[.75,0],[.66,0]]){x.style.setProperty('--sf',f);x.classList.toggle('short',!t);if(!bad())return}
    if(d&&over(d))for(const z of[.92,.85,.78,.72,.66,.6]){d.style.setProperty('--dz',z);if(!over(d))break}
    if(k&&over(k)){const R=[...k.querySelectorAll('.tsr')],m=document.createElement('p');m.className='tmr';k.append(m);let n=0;while(over(k)&&n<R.length-1){R[R.length-1-n].hidden=true;n++;m.textContent=`+${n} more`;m.title=R.slice(-n).map(e=>e.querySelector('b')?.textContent||'').join(', ')}}}
  // stops, switches and buttons: always complete
  function fitAct(){const a=$('.game .band>.act');if(!a)return;for(let z=1;z>=.5;z-=.04){a.style.setProperty('--az',z.toFixed(2));if(!over(a))return}}
  // the opponents' land lists: icons next to each other when the rows do not fit
  function fitLands(){for(const e of document.querySelectorAll('.game .foe .tlnd'))if(over(e)){e.closest('.tfr').classList.add('tight');if(over(e))e.classList.add('mini')}}
  // ---- hand: a gentle fan, the cards overlap a little and lift on hover
  // card size follows the space of the bottom row: as tall as the row allows, narrower only when many cards must fit
  function fan(){const h=$('.game .hand'),H=[...document.querySelectorAll('.game .hand>.c,.game .hand>.xpk')],n=H.length,m=(n-1)/2;
    // many cards in little room: they overlap more before they get smaller
    if(h&&n){const byH=Math.min((h.clientHeight-26)/1.3934,300),W=h.clientWidth-24,ov=n>1?Math.max(.14,Math.min(.45,(n-W/byH)/(n-1))):.14,byW=W/(n-(n-1)*ov);
      h.style.setProperty('--ov',ov.toFixed(3));h.style.setProperty('--hw',Math.max(40,Math.min(byH,byW))+'px')}
    for(const e of H)e.style.transition='none'; // the new cards lie in the fan from the start, only hovering moves them
    H.forEach((e,k)=>{e.style.setProperty('--fr',((k-m)*Math.min(1.2,8/n)).toFixed(2)+'deg');e.style.setProperty('--fy',(Math.abs(k-m)**1.6*Math.min(1.2,8/n)).toFixed(1)+'px')});
    if(h&&n){h.offsetWidth;getComputedStyle(H[0]).transform;for(const e of H)e.style.transition=''}}

  // opponents' cards grow with their panel; smaller again only when they do not fit
  const tz=()=>Math.max(1,Math.min(innerWidth/1600,innerHeight/950,1.8)).toFixed(3);
  // your battlefield grows with the window as well, as far as it fits
  function fieldSize(){const f=$('.game .fld'),z=+tz();if(!f)return;const s0=parseFloat(f.style.getPropertyValue('--s'))||1;
    shrinkFit(f,'--s',Math.max(s0,Math.min(1.25*z,2.2)),s0,.05);
    for(let q=.95;over(f)&&q>=.35;q-=.05)f.style.setProperty('--fz',q.toFixed(2))} // a very small window or a huge board
  // opponents' cards: as large as they fit; when they do not fit at a readable size, the land list shrinks to its icons,
  // then the least important cards go behind a "+N" button that opens the whole board. Cards that matter now stay.
  // o: smallest and largest tile and its shape on a phone, where your own board is built the same way
  function foeSize(o){const FMIN=o?.min||Math.round(Math.min(78,52*tz()));for(const e of document.querySelectorAll('.game :is(.foe,.fld) .fc')){if(!e.clientHeight)continue;const w=e.closest('.tfr'),fits=()=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1;
    const fit=()=>{const H=e.clientHeight;return shrinkFit(e,'--w0',Math.max(FMIN,Math.min(o?.max||140*tz(),Math.floor((H-10)/(o?.ratio||.8)))),FMIN,4,'px')};
    const n0=fit(),ok0=fits();if(ok0&&(!w||n0>=1.6*FMIN))continue;
    if(w){w.classList.add('tight');const n1=fit();if(ok0&&n1<=n0+4){w.classList.remove('tight');fit();continue}if(fits())continue}
    const p=G.players[+e.closest('[data-pl]').dataset.pl],L=[...e.querySelectorAll('.slot:not(.as .slot)')].map(s=>s.closest('.ah')||s).filter(s=>o||!s.querySelector(ruleT()?'.c.atk,.c.pkd,.c.sel':'.c.ok,.c.atk,.c.pkd,.c.sel')&&!/ r[RGYN]\b/.test(' '+(s.className+' '+(s.querySelector('.slot')?.className||'')))),cnt=s=>[...s.querySelectorAll('.c')].reduce((t,c)=>t+(+(c.querySelector('.q')?.textContent.slice(1))||1),0);
    // on a phone even many attackers do not fit: what matters now goes behind +N last
    if(o){const m=s=>s.querySelector('.c.sel,.c.pkd')?3:s.querySelector('.c.ok')?2:s.querySelector('.c.atk')||/ r[RGYN]\b/.test(' '+s.className)?1:0;L.sort((a,b)=>m(b)-m(a))}
    else if(ruleT())L.sort((a,b)=>!!b.querySelector('.c.ok')-!!a.querySelector('.c.ok')); // what a choice offers goes behind +N last
    const b=document.createElement('button');b.type='button';b.className='ti tmore';b.dataset.a='tbig';b.dataset.p=p.i;b.title='Show the whole board';b.textContent='+99';e.append(b);
    // binary search for how many have to go: every try costs a layout
    const vis=n=>{L.forEach((s,k)=>s.style.display=k>=L.length-n?'none':'');for(const z of e.querySelectorAll('.zf'))z.style.display=[...z.querySelectorAll('.slot')].some(s=>(s.closest('.ah')||s).style.display!=='none')?'':'none'};
    let lo=0,hi=L.length;while(lo<hi){const m=(lo+hi)>>1;vis(m);if(fits())hi=m;else lo=m+1}vis(lo);
    let n=0;for(const s of L.slice(L.length-lo)){n+=cnt(s);s.remove()}for(const z of e.querySelectorAll('.zf'))if(!z.querySelector('.slot'))z.remove();
    if(n)b.textContent='+'+n;else b.remove()}}
  // a choice whose options lie on the table: players and stack entries are marked like the cards, and in a long list only those
  // options stay buttons that are not in sight on the table. "Show all" brings the whole list back.
  function ruleTable(){const R=ruleT(),d=$('.game .det .rps.tg');if(!R||R.none||!d||NET.spec)return;
    const B=[...d.querySelectorAll('[data-pick]')],inn=(e,q)=>{const a=e.getBoundingClientRect(),b=q.getBoundingClientRect();return a.width>0&&a.left>=b.left-2&&a.top>=b.top-2&&a.right<=b.right+2&&a.bottom<=b.bottom+2};
    const see=new Set();
    for(const[k,j]of R.p){const e=k===HU?$('.game .st'):$(`.game .foe[data-pl="${k}"] .hd`);if(e&&(e.offsetWidth||!WQ.matches))see.add(j)}
    for(const[k,j]of R.s){const e=$(`.game .tsr[data-sid="${k}"]`);if(e){e.classList.add('rtg');e.dataset.a='rulePick';e.dataset.seq=R.P.seq;e.dataset.pick=j}}
    for(const p of G.players)for(const g of groups(p.bf)){const L=g.filter(i=>R.c.has(i.id)),e=L.length&&$(`.game :is(.foe .fc,.fld) .c.ok[data-id="${g[0].id}"]`),q=e&&e.closest('.fc,.fld');if(q&&(!WQ.matches||inn(e,q)))for(const i of L)see.add(R.c.get(i.id))}
    if(!see.size)return;const all=U.rall===R.P.seq,cut=B.length>6&&!all;
    if(cut)for(const b of B)b.hidden=see.has(+b.dataset.pick);
    d.insertAdjacentHTML('beforebegin',`<p class="rpt">${cut?'':'Or '}${cut?'C':'c'}lick a marked card or player on the table.${cut?` <button type="button" class="tb" data-a="rall">Show all ${B.length}</button>`:''}</p>`)}
  // a click on a card or player that the choice offers answers with that option; equal cards stay one pile only while all of them are offered
  const pickT=(k,id)=>{const R=ruleT(),j=netWatch()?null:R?.[k].get(id);if(j==null)return false;U.sel=U.pl=null;H.rulePick({seq:R.P.seq,pick:j});return true};
  const sel0=H.sel,pl0=H.pl,groups0=groups;
  H.sel=d=>{if(!pickT('c',+d.id))sel0(d)};H.pl=d=>{if(!pickT('p',+d.p))pl0(d)};
  groups=L=>{const R=ruleT(),A=groups0(L);return R?.c.size?A.flatMap(g=>[g.filter(i=>R.c.has(i.id)),g.filter(i=>!R.c.has(i.id))].filter(x=>x.length)):A};
  H.rall=()=>{U.rall=ruleT()?.P.seq;render()};
  // ---- look of every screen: teal glass on the playmat (default), or the classic light/dark look of the Appearance option
  const LOOKS=[['glass','Teal glass on the playmat'],['classic','Classic']];
  const glass=()=>S.look!=='classic';
  function look(){const r=document.documentElement;
    if(glass())r.dataset.look='glass';else delete r.dataset.look;
    r.dataset.view=WQ.matches?view():'panels';
    const m=matOk(S.mat)?S.mat:'teal';r.dataset.mat=m==='own'&&!matUrl?'teal':m;r.toggleAttribute('data-scene',glass()&&SCENES.includes(m));
    if(m==='own'&&matUrl)r.style.setProperty('--matimg',`url("${matUrl}")`);else r.style.removeProperty('--matimg');
    r.style.setProperty('--tz',WQ.matches?tz():'1')}
  const pick=(id,c,label,L,v,dis=()=>false)=>`<label>${label}<select id="${id}" data-c="${c}">${L.map(([k,t])=>`<option value="${k}"${v===k?' selected':''}${dis(k)?' disabled':''}>${t}</option>`).join('')}</select></label>`;
  const matControls=()=>pick('tlook','tlook','Look',LOOKS,glass()?'glass':'classic')+pick('tmat','tmat','Playmat',MATS,matOk(S.mat)?S.mat:'teal',k=>k==='own'&&!matUrl)+
    `<label class="b tfile">Use your own picture (PNG, JPEG or WebP, up to 5 MB)<input type="file" data-c="tmatf" accept="image/png,image/jpeg,image/webp"></label>`;
  // added to the game menu and to the options on the start page
  const seatControls=()=>`<fieldset class="tcolf"><legend>Seat colours</legend>${G.players.map(p=>{const cur=COLS.indexOf(colOf(p));return`<label>${sym(p)}${p.i===HU?'You':esc(p.name)}<select data-c="tcol" data-r="${rs(p)}">${COLS.map((c,k)=>`<option value="${k}"${k===cur?' selected':''}>${c[0]} (${SHAPE[c[2]]})</option>`).join('')}</select></label>`}).join('')}</fieldset>`;
  function matMenu(){const e=$('#pop');if(!U.more||!e||e.querySelector('#tmat'))return;
    e.querySelector('label')?.insertAdjacentHTML('beforebegin',(WQ.matches?pick('tview','tview','Table design',VIEWS,view()):'')+seatControls()+matControls()+'<p class="dim">Your own picture stays in this browser and is not sent to anyone.</p>');place()}
  // before the game: the three table designs with a small sketch of each. Only for this browser; phones have their own designs (ui-phone.js).
  const viewPick=()=>!WQ.matches?PHONE.viewPick():`<fieldset class="tvp"><legend>Table design</legend>${VIEWS.map(([k,t])=>`<label><input type="radio" name="tview" data-c="tview" value="${k}"${view()===k?' checked':''}><span class="tvs tvs-${k}" aria-hidden="true"><i></i><i></i><i></i><i class="f"></i><i class="h"></i><i class="a"></i></span><b>${t}</b></label>`).join('')}</fieldset>`;
  app.addEventListener('change',e=>{const t=e.target,c=t.dataset?.c;
    if(c==='tlook'){S.look=t.value==='classic'?'classic':'glass';save();U.more=0;render()}
    else if(c==='tview'){S.tview=t.value;save();if(U.view==='game')render()}
    else if(c==='tmat'){if(matOk(t.value)&&(t.value!=='own'||matUrl)){S.mat=t.value;save()}render()}
    else if(c==='tmatf'){const f=t.files?.[0];t.value='';matFile(f)}
    else if(c==='tcol'){const r=+t.dataset.r,k=+t.value;if(r>=0&&r<8&&COLS[k]){S.tcol=[...(Array.isArray(S.tcol)?S.tcol:[])];S.tcol[r]=k;save()}render()}});
  // the look and playmat choices live on the settings page of the main menu (ui-menu.js) and in the game menu

  let lastG=null;
  function deco(){
    if(G!==lastG){lastG=G;zp=null}
    const g=$('.game'),me=ME();g.classList.add('tw');g.classList.toggle('myturn',G.active===HU);
    foeExtras();
    if(!NET.spec){const ph=$('.game>header .ph'),a=G.players[G.active];if(ph&&a){const L=stops(rs(a)),M=[[0,1],[2],[3],[4],[5],[6]];ph.querySelectorAll('li').forEach((li,j)=>{if(M[j]?.some(k=>L.includes(k))){li.classList.add('tstop1');li.insertAdjacentHTML('beforeend','<i class="tstop" role="img" aria-label="Stop set"></i>')}})}}
    // "Moment!" window: the bar that runs out sits right above the button
    if((U.wait==='moment'||U.wait==='stack'&&$('.game .det .mwbar'))&&!$('.game .band>.act .mwbar'))$('.game .band>.act')?.insertAdjacentHTML('afterbegin',mwBar())
    {const h=$('.game>header h1'),w=$('.game>.who');if(h&&w)h.after(w);const md=$('.game .band>.tmds');if(md)$('.game .band>.act')?.prepend(md)}
    bigHead();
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
    // hand size, mana and your markers stand at the end of the log line, so the buttons have the whole height
    {const k=$('.game>.tk')||$('.game .tk');if(k)$('.game .ttk')?.append(k)}
    // what you can still do this turn stays visible at the end of the log line
    {const nx=$('.game .det.thide .nxh');if(nx)$('.game .ttk .tk')?.before(nx)}
    // a hand card's menu offers the large details
    {const w=U.sel!=null&&!U.mode&&where(U.sel),r=w&&w.z==='hand'&&U.tdet!==U.sel&&$('#pop .row');if(r)r.insertAdjacentHTML('beforeend',`<button class="b" data-a="tdet">Details</button>`)}
    // top card of the library: only to look at -> it lies face up on the library pile; playable from there -> it shares the commander column
    {const cz=$('.game .cz'),t=me.lib[0],c=t&&cz?.querySelector(`.c[data-id="${t.id}"]`);if(c){c.nextElementSibling?.tagName==='SPAN'&&c.nextElementSibling.remove();if(stat(me,'tp').length&&topOk(me,t)){const pl=$('.game .piles .pile.zlib');if(pl){const w=document.createElement('div');w.className='ptopw';const lb=pl.querySelector('span')?.offsetHeight||19,hh=pl.offsetHeight-lb-2;w.style.cssText=`left:${pl.offsetLeft}px;top:${pl.offsetTop}px;width:${pl.offsetWidth}px;height:${hh}px`;c.style.setProperty('--w',Math.min(pl.offsetWidth,hh/1.3934)+'px');w.insertAdjacentHTML('beforeend',`<b class="ptc">${me.lib.length}</b>`);c.title+=' (top of your library, you may play it)';w.append(c);pl.after(w)}else c.remove()}else c.remove()}}
    {const L=[...document.querySelectorAll('.game .det .sr[data-st]')];if(L.length>1){for(const e of L.slice(1))e.remove();const h=$('.game .det h2');if(h&&h.textContent==='Order')h.textContent='Top of the stack'}}
    fitAll();fieldSize();fan();foeSize();fitLands();ruleTable();arrows();place();matMenu();ovPos();fitInfo($('#tpin'));fitStack();fitAct();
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
    for(const a of (G.cb?.atks||[]).filter(a=>strikesNow(a.id))){const c=elOf({id:a.id}),e=c?.classList.contains('c')&&(c.closest('.slot')||c),d=G.players[a.def];if(!e||!d)continue;
      const w=a.pw!=null&&byId(a.pw);e.insertAdjacentHTML('beforeend',`<span class="tdef${a.def===HU?' you':''}">→ ${w?esc(card(w).n):a.def===HU?'You':esc(d.name)}</span>`)}
    // the card the shown stack entry comes from gets a thin outline instead of an arrow into the side panels
    for(const e of document.querySelectorAll('.c.tsrc'))e.classList.remove('tsrc');
    {const it=U.hst!=null&&G.stack.find(s=>s.id===U.hst)||G.stack.at(-1);const e=it&&byId(it.c.id)&&elOf({id:it.c.id});if(e&&e.classList.contains('c')){e.classList.add('tsrc');e.style.setProperty('--hc',drawC(seatC(it.p)))}}const l=$('#life');if(!l)return;l.querySelector('.thl')?.remove();l.classList.toggle('thit',me.length>0);
    if(me.length){const c=me[0].c;l.style.setProperty('--hc',drawC(c));
      l.insertAdjacentHTML('beforeend',`<span class="thl">${esc([...new Set(me.map(r=>r.l).filter(Boolean))].join(' · ')||'targets you')}</span>`)}else l.style.removeProperty('--hc')};
  // ---- someone else casts or activates something: the floating box in the middle, every time, also when you can respond
  // (ui-flow.js and ui-online.js show it only when you can't), and a small box in that player's panel for a few seconds longer
  let boxed=new Set(),last={},boxG=0,logN=0;
  const fx0=fxToast;
  fxToast=function(it){if(it?.id!=null)boxed.add(it.id);fx0(it);const p=G?.players?.[it?.p],e=typeof document!=='undefined'&&document.querySelector('.fxt');if(p&&e)e.style.setProperty('--sc',colOf(p)[1])};
  const plain=it=>it.trig&&!it.ab&&!(it.fx||[]).some(f=>f.tg!=null||f.tf!=null); // simple triggers stay in the log
  function casts(){if(U.view!=='game'||!G){boxed.clear();last={};logN=0;return}
    if((G.nid||0)<boxG){boxed=new Set(G.stack.map(s=>s.id));last={};logN=G.lc||0}boxG=G.nid||0; // undo or another game
    const N=G.stack.filter(it=>it.p!==HU&&it.c&&!plain(it)),on=new Set(N.map(it=>it.p));
    for(const it of N){const l=last[it.p];if(!l||l.id!==it.id&&!N.some(x=>x.id===l.id&&N.indexOf(x)>N.indexOf(it)))last[it.p]={id:it.id,c:it.c,n:card(it.c).n,w:it.trig?(it.ab?'activates':'triggers'):'casts',t:Date.now()}}
    // casts that came and went between two pictures ("Skip", auto-pass): the small box still names the latest one
    for(const l of logN?G.log.filter(l=>l.n>logN&&l.p>=0&&l.p!==HU):[]){const n=/ casts (.+?)\.$/.exec(l.s)?.[1],c=n&&find(n);if(c&&!on.has(l.p)&&last[l.p]?.n!==c.n)last[l.p]={id:null,c:{id:-7,k:n,o:l.p,c:l.p},n:c.n,w:'casts',t:Date.now()}}logN=G.lc||logN;
    for(const p in last)if(on.has(+p))last[p].t=Date.now();else if(Date.now()-last[p].t>6000)delete last[p];
    const nw=N.filter(it=>!boxed.has(it.id));if(!nw.length)return;for(const it of nw)boxed.add(it.id);try{fxToast(nw.at(-1))}catch(e){console.error(e)}}
  const castBox=p=>{const l=last[p.i];if(!l)return'';const live=G.stack.some(s=>s.id===l.id),ms=Date.now()-l.t;
    return`<span class="tcst${live?' live':''}"${live?'':` style="animation-delay:-${ms}ms"`} title="${esc(l.n)}"><span class="tcp">${cardEl({...l.c,id:-7},{a:'noop'}).replace(/^<button/,'<span').replace(/<\/button>$/,'</span>')}</span><small>${l.w}</small><b lang="en">${esc(l.n)}</b></span>`};
  // every render builds the table anew: pictures that are already loaded move over to the new cards, so nothing loads or flashes again
  function keepPics(draw){const P=new Map(),src=e=>e.getAttribute('src'),of=e=>src(e)+' '+e.closest('.c')?.dataset.id,add=(k,e)=>P.has(k)?P.get(k).push(e):P.set(k,[e]),used=new Set();
    for(const e of app.querySelectorAll('img[data-k]'))if(e.complete&&e.naturalWidth){add(of(e),e);add(src(e),e)}
    draw();if(!P.size)return;
    // first the picture of the same card, then any other with the same art
    for(const key of[of,src])for(const e of app.querySelectorAll('img[data-k]')){if(used.has(e))continue;const o=P.get(key(e))?.find(x=>!used.has(x));if(o){used.add(o);e.replaceWith(o)}}}
  const render1=render;
  // a redraw while the pointer rests on a card: its details come straight back (no mouse event would bring them)
  let mx=-1,my=-1;app.addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY},true);
  const rehover=()=>{if(U.view!=='game'||mx<0||$('#hov')?.className==='on')return;const e=document.elementFromPoint(mx,my);if(e?.closest('.c[data-id],.tcn[data-id],.tlr[data-id]'))e.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}))};
  render=function(){const open=$('#hov')?.className==='on';try{look()}catch(e){console.error(e)}try{syncStops()}catch(e){console.error(e)}try{casts()}catch(e){console.error(e)}keepPics(()=>{render1();try{if(on())deco();else{zp=null;if(U.view==='game'&&$('.game')){PHONE.menu();if(PHONE.on())PHONE.deco();ruleTable()}}}catch(e){console.error(e)}});if(open)rehover()};
  WQ.addEventListener('change',()=>render());
  let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{look();if(on())ovPos()},100)});look();
  // a double click on a pass button passes once: the second click was meant for the window that is already gone
  app.addEventListener('click',e=>{if(e.detail>1&&['ok','pass','passc','mpass'].includes(e.target.closest?.('[data-a]')?.dataset.a)){e.stopPropagation();e.preventDefault()}},true);
  return{on,big,drawer,foeSize,matControls,modes,sym,colOf,colAt,symAt,shown,viewPick}
})();
