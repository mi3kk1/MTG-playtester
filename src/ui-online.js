// Part of the interface, inserted by the build into ui.js at /*ONLINE*/ (order: src/ui-parts.js). Online play: lobby, table chat, the game over the network.
// ---------- Online play: only when the page comes from the self-hosted server (server/, /ws) ----------
// Lobby: a table with a 6-letter code and up to 4 seats; everyone picks a deck and says they are ready, the host may add
// computer opponents and starts the game. The token from 'welcome' stays in sessionStorage, so a reload takes the seat back.
// Game: the server runs it (server/game.mjs). This browser gets its own view of the game ('view': other hands and the
// libraries face down), draws it from its own seat (HU), and sends what its player does as commands (CM, 'act').
// Only the player whose decision it is (owner()) can act; everyone else watches.
const ON={avail:false,tab:LS.get('ontab','solo'),ws:null,st:'off',me:null,tok:null,fresh:null,room:null,err:'',pend:null,code:'',name:'',try:0,ping:null,again:null,dk:'',ai:'',busy:false};
const NET={srv:false,wait:false,seq:0,fin:false};
const onSS={get(){try{return sessionStorage.getItem('ctt.ontok')}catch{return null}},set(v){try{v?sessionStorage.setItem('ctt.ontok',v):sessionStorage.removeItem('ctt.ontok')}catch{}}};
// with accounts (ON.acct, from /healthz) the name is the account name and can't be changed here
const onName=()=>(ON.acct?.name||ON.name||LS.get('onname','')||S.names?.[0]||'').trim();
const onNameBox=(N,ph)=>ON.acct?`<p class="onacct">Playing as <b>${esc(ON.acct.name)}</b> · <a href="/account">Account</a>${ON.acct.admin?' · <a href="/admin">Admin</a>':''} · <a href="#" data-a="onlogout">Log out</a></p>`
  :`<label class="onn">Your name<input id="onn" data-c="onn" maxlength="24" autocomplete="nickname" value="${N}"${ph?' placeholder="Name"':''}></label>`;
// invite link; a host who opened the page as localhost gets the computer's network address instead, which friends can open
const onLink=c=>{const l=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)&&ON.lan?.[0];return(l?`${location.protocol}//${ON.lan[0]}${location.port?':'+location.port:''}`:location.origin)+location.pathname+'?table='+c};
const onMeSeat=()=>ON.room?.seats.find(s=>s.id===ON.me);
const onHost=()=>!!ON.room&&ON.room.host===ON.me;
const onDeckOk=k=>!!k&&getDeck(k).n>=40;
// why the host can't start yet ('' = everything is fine)
function onWhy(){const R=ON.room;if(!R)return'';const P=R.seats,n=P.length+R.ai.length;
  if(n<2)return'Invite someone with the link, or add a computer opponent.';
  if(P.some(s=>!s.online))return'Someone at the table has lost the connection.';
  if(!onDeckOk(S.seats[0]))return'Choose your deck.';
  const w=P.filter(s=>s.id!==ON.me&&!s.ready);return w.length?`Waiting until ${w.map(s=>esc(s.name)).join(', ')} ${w.length>1?'are':'is'} ready.`:''}
function onTabs(){const t=(k,l)=>`<button class="ontab${ON.tab===k?' on':''}" data-a="ontab" data-k="${k}" role="tab" aria-selected="${ON.tab===k}">${l}</button>`;
  return`<div class="ontabs" role="tablist">${t('solo','Solo against the computer')}${t('online','Online with friends')}</div>`}
// the commander of another seat, once its card is known here
const onCmd=s=>(Array.isArray(s.cmd)?s.cmd:[]).map(n=>typeof n==='string'?find(n)?.n:null).find(Boolean);
// cards and pictures of the other seats' commanders: look up what this browser doesn't have yet
function onPics(){const R=ON.room;if(!R)return;const L=[...R.seats.filter(s=>s.id!==ON.me),...R.ai].flatMap(s=>Array.isArray(s.cmd)?s.cmd:[]).filter(n=>typeof n==='string');
  learnNew(L.filter(n=>!find(n)));want(L.map(n=>find(n)?.n).filter(Boolean))}
function onPage(){
  if(!ON.avail)return onNoServer();
  const R=ON.room,N=esc(onName()),st=ON.st==='conn'?'Connecting …':ON.st==='lost'?'Connection lost, reconnecting …':'';
  const msg=`<p class="dim s" aria-live="polite">${ON.err?`<b class="bad">${esc(ON.err)}</b> `:''}${st}</p>`;
  const last=!R&&LS.get('onlast',null),back=last&&last.tok!==ON.tok&&Date.now()-last.at<3*3600e3&&/^[A-Z0-9]{6}$/.test(last.code)?last:null;
  if(!R)return`<section id="onl" class="onl">${back?`<div class="oncard onback"><h2>Back to table ${esc(back.code)}?</h2><p class="dim s">You were at this table in another window. If the game is still running, you get your seat back.</p><div class="row"><button class="b p" data-a="onback">Return to the table</button><button class="b" data-a="onforget">No, thanks</button></div></div>`:''}<p>Everyone plays in their own browser. One of you opens a table and sends the link, the others join.</p>
  ${onNameBox(N,1)}
  <div class="onchoice"><div class="oncard"><h2>New table</h2><p class="dim s">You become the host: you can add computer opponents and you start the game.</p><button class="b p" data-a="onnew"${ON.st==='conn'?' disabled':''}>Open a table</button></div>
  <div class="oncard"><h2>Join a table</h2><label>Code from the invitation<input id="onc" data-c="onc" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(ON.code)}" placeholder="ABC234"></label><button class="b p" data-a="onjoin"${ON.st==='conn'?' disabled':''}>Join</button></div></div>${msg}</section>`;
  const me=onMeSeat(),host=onHost(),free=4-R.seats.length-R.ai.length,ok=onDeckOk(S.seats[0]);
  // the others in table order, counted from my seat, so the colours are the ones of the game
  const T=[...R.seats,...R.ai.map((a,i)=>({...a,bot:1,i}))],at=Math.max(0,R.seats.findIndex(s=>s.id===ON.me)),O=[...T.slice(at+1),...T.slice(0,at)];
  const state=s=>!s.online?'<span class="bad">offline</span>':s.id===R.host?'<span class="tag">host</span>':s.ready?'<span class="gd">✓ Ready</span>':s.deck?'<span class="dim">choosing …</span>':'';
  const other=(s,j)=>`<li class="lobp${s.bot?' ai':''}" style="--sc:${TABLE.colAt(j)[1]}">${lobCard(j,onCmd(s),`<span class="lobb">${TABLE.symAt(j)}</span>`)}<div class="lobd"><div class="lobh">${TABLE.symAt(j)}<h2>${esc(s.name)}</h2>${s.bot?'<span class="tag">computer</span>':state(s)}</div><p class="lobk">${s.deck?esc(s.deck):'<span class="dim">No deck yet</span>'}</p>${s.bot&&host?`<div class="sbt"><button class="b" data-a="ondelai" data-i="${s.i}">Remove</button></div>`:''}</div></li>`;
  const lan=/^(localhost|127\.0\.0\.1|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
  const invite=()=>`<div class="lobd"><h2>Invite friends</h2><p class="lobcode">${esc(R.code)}</p><div class="onrow"><input id="onlink" class="grow" readonly aria-label="Invite link" value="${esc(onLink(R.code))}"><button class="b p" data-a="oncopy">Copy link</button></div>${lan?'<p class="dim s">Works in the same network. For friends elsewhere see “Self-hosting” in the README.</p>':''}</div>`;
  const aiSel=()=>`<select id="onaik" data-c="onai" aria-label="Deck of the computer opponent">${deckGroups().map(([g,L])=>`<optgroup label="${esc(g)}">${L.map(x=>`<option value="${esc(x)}"${x===(ON.ai||S.seats[0])?' selected':''}>${esc(dname(x))}</option>`).join('')}</optgroup>`).join('')}</select>`;
  const addAi=()=>!host?'':ON.acct&&ON.cat?onBotPick(R):`<div class="lobd"><h2>Computer opponent</h2><div class="onrow"><div class="grow">${aiSel()}</div><button class="b" data-a="onaddai">Add</button></div></div>`;
  // free seats: the first one holds the invitation, the last one the computer opponents
  const seats=Array.from({length:free},(_,i)=>{const h=(i?'':invite())+(i===free-1?addAi():'');return`<li class="lobp free">${h||'<h2 class="dim">Free seat</h2>'}</li>`});
  const nm=ON.acct?`<h2>${esc(ON.acct.name)}</h2>`:`<input class="lobn" id="onn" data-c="onn" maxlength="24" autocomplete="nickname" aria-label="Your name" title="Click to change your name" value="${N}">`;
  const why=onWhy(),hn=esc(R.seats.find(s=>s.id===R.host)?.name||'the host');
  return`<section id="onl" class="lobg">${seat(0,{name:nm,tag:me?state(me):''})}<ol class="lobo onp">${O.map((s,i)=>other(s,i+1)).concat(seats).join('')}</ol>
  <section class="lobp lobs">${TABLE.viewPick()}${host?`${R.ai.length?SEG.lvl():''}${SEG.mull()}${seg('clock','Time per decision',[['60','1 min'],['180','3 min'],['600','10 min'],['0','No limit']],S.clock||'180')}`:''}
  ${R.watch?.length?`<p class="dim s">Watching: ${R.watch.map(esc).join(', ')}. They take a free seat after the game.</p>`:''}<h3>Chat</h3>${chatBox('chin')}
  <div class="lobgo">${host?`<button class="b p big" data-a="onstart"${why||ON.busy?' disabled':''}>${ON.busy?'Dealing …':'Start game'}</button><p class="dim">${why||'Everyone is ready.'}</p>`
    :`<button class="b ${me?.ready?'':'p '}big" data-a="onready"${ok?'':' disabled'}>${me?.ready?'Not ready after all':'I’m ready'}</button><p class="dim">${me?.ready?`Waiting for ${hn} to start the game.`:ok?`${hn} starts the game once everyone is ready.`:'Choose a deck with at least 40 cards first.'}</p>`}${ON.err||st?msg:''}</div></section></section>`}
// with accounts: a computer opponent plays a deck from the server. First find a player (search), then one of their decks
// or a random one. Players at the table come first, the standard decks are one more "player".
function onCat(){if(!ON.acct||ON.catBusy)return;ON.catBusy=1;fetch('/api/decks/catalog',{method:'POST',headers:{'content-type':'application/json'},body:'{}',cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.players)){ON.cat=j;onDraw()}}).catch(()=>{}).finally(()=>{ON.catBusy=0})}
function onBotPick(R){const C=ON.cat,at=new Set(R.seats.map(s=>s.name.toLowerCase()));
  const P=[...C.players.filter(p=>at.has(p.name.toLowerCase())),{id:'std',name:'Standard decks',decks:C.standard},...C.players.filter(p=>!at.has(p.name.toLowerCase()))].filter(p=>p.decks.length);
  const q=(ON.aiQ||'').trim().toLowerCase(),M=(q?P.filter(p=>p.name.toLowerCase().includes(q)):P).slice(0,6),sel=P.find(p=>String(p.id)===String(ON.aiP));
  const list=M.length?M.map(p=>`<button class="b s${sel===p?' p':''}" data-a="onaip" data-p="${esc(String(p.id))}">${esc(p.name)}${at.has(p.name.toLowerCase())?' <span class="tag">at the table</span>':''} <span class="dim">${p.decks.length}</span></button>`).join(''):'<span class="dim s">No player with decks found.</span>';
  const dk=sel?`<select id="onaid" class="grow" aria-label="Deck of the computer opponent"><option value="r">Random deck (nobody sees which)</option>${sel.decks.map(d=>`<option value="${d.id}"${String(d.id)===String(ON.aiD)?' selected':''}>${esc(d.name)} (${d.n} cards)</option>`).join('')}</select><button class="b" data-a="onaddai">Add</button>`:'';
  return`<div class="lobd onbot"><div class="lobh"><h2>Computer opponent</h2><input id="onaiq" type="search" maxlength="24" autocomplete="off" spellcheck="false" aria-label="Player whose deck it plays" value="${esc(ON.aiQ||'')}" placeholder="Search a player"></div><div class="onbotp">${list}</div>${dk?`<div class="onrow">${dk}</div>`:'<p class="dim s">Choose whose deck it plays.</p>'}</div>`}
// the page did not come from the game server (GitHub Pages, a file from disk): explain how to get there
function onNoServer(){const file=location.protocol==='file:';
  return`<section id="onl" class="onl"><p>Online games run on a small server that one of you starts on their computer. ${file?'This page was opened as a file':'This page comes from a site without that server'}, so it cannot open a table itself: open the page from the server instead.</p>
  <div class="onchoice"><div class="oncard"><h2>Go to a server</h2><label>Server address<input id="onsrv" maxlength="200" autocomplete="url" spellcheck="false" value="${esc(ON.srv||LS.get('onsrv',''))}" placeholder="http://192.168.1.20:8080"></label><button class="b p" data-a="onsrvgo">Open</button><p class="dim s">The server shows its address when it starts. An invite link from a friend (ending in ?table=ABC234) works directly, too.</p>${ON.err?`<p class="s"><b class="bad">${esc(ON.err)}</b></p>`:''}</div>
  <div class="oncard"><h2>Start your own server</h2><ol class="s onsteps"><li>Install <b>Bun</b> from bun.sh (one command, free).</li><li>In the game folder, double-click <b>start-server.cmd</b> (Windows) or run <code>bun start</code>.</li><li>Open the address it shows and choose <b>Online with friends</b>. Friends in the same network use the other address it shows; for friends elsewhere see the README.</li></ol></div></div></section>`}
// table chat: a box on the table page, a panel next to the bar during the game
function chatLines(){const L=ON.chat||[];return L.length?L.map(x=>`<p class="${x.me?'me':''}"><b>${esc(x.from)}</b> ${esc(x.text)}</p>`).join(''):'<p class="dim">No messages yet.</p>'}
function chatBox(id){return`<div class="chat"><div class="chl" aria-live="polite">${chatLines()}</div><div class="chr"><input class="chin"${id?` id="${id}"`:''} maxlength="300" autocomplete="off" placeholder="Message to the table" aria-label="Message to the table"><button class="b s" data-a="chsend">Send</button></div></div>`}
function chatSend(inp){const t=(inp?.value||'').trim();if(!t)return;onSend({t:'chat',text:t});inp.value=''}
function chatDraw(){
  for(const l of document.querySelectorAll('.chat .chl')){l.innerHTML=chatLines();l.scrollTop=l.scrollHeight}
  if(G?.net&&U.view==='game')netBar()}
function chatPanel(){let p=$('#chatp');if(!ON.chOpen||!G?.net||U.view!=='game'){p?.remove();return}
  if(!p){p=document.createElement('div');p.id='chatp';p.innerHTML=chatBox();document.body.append(p);
    p.addEventListener('click',e=>{if(e.target.closest('[data-a=chsend]'))chatSend(p.querySelector('.chin'))});
    p.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();chatSend(e.target)}else if(e.key==='Escape')H.chtoggle()});
    setTimeout(()=>p.querySelector('.chin')?.focus())}
  const l=p.querySelector('.chl');l.innerHTML=chatLines();l.scrollTop=l.scrollHeight}
// redraws only the online part, so typing elsewhere on the page is not interrupted
function onDraw(){if(U.view!=='setup'){netBar();return}const e=$('#onl');if(!e){if(ON.avail&&$('.setup'))render();return}
  if(e.contains(document.activeElement)&&document.activeElement.matches('select'))return; // an open menu would close
  const a=document.activeElement,id=a?.id,s=a?.selectionStart,t=a?.selectionEnd,line=$('#chin')?.value;e.outerHTML=onPage();if(line&&$('#chin'))$('#chin').value=line; // a half-written chat line stays
  const h=$('.setup.lob>.mtop');if(h)h.outerHTML=MENU.top();onDeckSync();
  const n=id&&$('#'+id);if(n&&n.closest('#onl')){n.focus();try{n.setSelectionRange(s,t)}catch{}}}
// tells the table which deck this player brings, whenever it changes
function onDeckSync(){const R=ON.room;if(!R||R.playing)return;const k=S.seats[0];if(!onDeckOk(k))return;
  const d={label:dname(k).slice(0,80),text:deckText(k),c:S.lists[k]?.c||null},sig=d.label+'|'+d.c+'|'+d.text;if(sig===ON.dk)return;ON.dk=sig;onSend({t:'deck',...d})}
const onSend=m=>{if(ON.ws?.readyState===1)ON.ws.send(JSON.stringify(m))};
function onConnect(){
  if(ON.ws&&ON.ws.readyState<2)return;clearTimeout(ON.again);ON.fresh=null;
  const u=new URL('ws',location.href);u.protocol=location.protocol==='https:'?'wss:':'ws:';u.search='';
  let w;try{w=new WebSocket(u)}catch{ON.st='off';ON.err='Online play is not available here.';return onDraw()}
  ON.ws=w;if(ON.st!=='lost')ON.st='conn';onDraw();
  w.onmessage=e=>{if(ON.ws===w){let m;try{m=JSON.parse(e.data)}catch{return}onMsg(m)}};
  w.onclose=e=>{if(ON.ws!==w)return;ON.ws=null;clearInterval(ON.ping);dropHand();
    if(e.code===4000){ON.st='off';ON.room=null;ON.err='This seat was taken over in another tab or window.';return onDraw()}
    if(e.code===4001||e.code===1006&&ON.acct&&ON.try>2){fetch(new URL('healthz',location.href),{cache:'no-store'}).then(r=>r.json()).then(j=>{if(!j.user)location.replace('/login')}).catch(()=>{})} // logged out elsewhere
    if(ON.room||ON.pend){ON.st='lost';ON.try++;ON.again=setTimeout(onConnect,Math.min(15000,1000*2**Math.min(ON.try,4)))}
    else ON.st='off';
    onDraw()}}
// connection lost: another player's hand leaves the screen and this browser. The seat gets the same view again when it is
// back, so its number must count as new.
function dropHand(){const P=G?.net&&G.prompts?.[0];if(!P?.privateHand)return;delete P.privateHand;NET.seq=0;if(U.view==='game')render()}
const onClose=()=>{onSS.set(null);const w=ON.ws;ON.ws=null;clearInterval(ON.ping);w?.close(1000);ON.st='off'};
function onPend(){if(!ON.pend)return;const p=ON.pend;ON.pend=null;onSend({t:'hello',name:onName()});onSend(p)}
function onMsg(m){
  if(m.t==='welcome'){
    const old=onSS.get();
    if(old&&old!==m.token&&!ON.fresh){ON.fresh=m.token;return onSend({t:'resume',token:old})}
    ON.me=m.id;ON.tok=m.token;onSS.set(m.token);ON.st='ok';ON.try=0;
    clearInterval(ON.ping);ON.ping=setInterval(()=>onSend({t:'ping'}),45000);
    onPend();return onDraw()}
  if(m.t==='room'){const was=ON.room;ON.room=m;ON.err='';ON.code='';if(ON.tok)LS.set('onlast',{tok:ON.tok,code:m.code,at:Date.now()});if(!was)LS.set('ontab',ON.tab='online');if(!m.playing)onPics();
    if(!was||was.code!==m.code){ON.dk='';ON.chat=[];ON.unread=0;onCat()}
    if(!m.playing&&G?.net&&U.view==='game'){netOff();U.view='setup';ON.tab='online';U.dlg=null;U.mode=null;scrollTo(0,0);ON.busy=false;if(ON.rematch){ON.rematch=false;const me=m.seats.find(s=>s.id===ON.me);if(me?.deck&&!me.ready&&m.host!==ON.me)onSend({t:'ready',on:true})}return render()} // the host went back to the table
    if(!m.playing){ON.busy=false;ON.deal=null}
    if(G?.net&&U.view==='game')netBar();
    return onDraw()}
  if(m.t==='left'){ON.room=null;LS.del('onlast');onClose();return onDraw()}
  if(m.t==='decks')return netDeal(m);
  if(m.t==='view')return netGot(m);
  if(m.t==='chat'||m.t==='chatlog'){const L=m.t==='chat'?[m]:Array.isArray(m.lines)?m.lines:[];ON.chat=(m.t==='chat'?ON.chat||[]:[]).concat(L.filter(x=>x&&typeof x.text==='string').map(x=>({from:String(x.from||'?'),me:x.id===ON.me,text:x.text}))).slice(-30);
    if(m.t==='chat'&&m.id!==ON.me&&!ON.chOpen)ON.unread=(ON.unread||0)+1;return chatDraw()}
  if(m.t==='error'){
    if(m.code==='resume'){const lost=!!ON.room;ON.room=null;ON.tok=ON.fresh;ON.me=null;onSS.set(ON.fresh);ON.st='ok';ON.try=0;
      LS.del('onlast');ON.err=lost?'Your seat at the table was given up.':'That table no longer keeps a seat for you.';
      if(ON.pend)onPend();else onClose();
      return onDraw()}
    if(m.code==='act'&&NET.srv&&G?.net){NET.wait=false;U.note=m.msg;return netGo()} // the server refused an action
    ON.busy=false;ON.err=m.msg||'Something went wrong.';if(!ON.room&&ON.ws)onClose();return onDraw()}}
function onGo(p){
  const n=onName();if(!n){ON.err='Enter your name first.';onDraw();return $('#onn')?.focus()}
  ON.err='';ON.pend=p;if(ON.ws?.readyState===1&&ON.st==='ok')onPend();else onConnect();onDraw()}

// ---- the game over the network
// the "Moment!" window that is open for this player now (someone else's triggered ability on the stack)
const momentMine=()=>{const it=G?.stack.at(-1);return it&&!it.ok&&!G.over&&!G.fault&&!G.opPause&&it.mw?.includes(HU)&&!it.okh?.[HU]&&momentOpen(it)?it:null};
// whose decision is it? null: nobody's, the holder lets the computer opponents play on
// Publish one decision number per actionable window, independent of view
// delivery, clocks and reconnects. Never include a private prompt payload.
// Several players can have a window at once (combat stops, blocks, mulligans), each with a number of their own: seat → {ref, key, id}.
let decisionSerial=0, lastDecision=new Map();
function decisionFields(){
  const top=G.stack.at(-1),prompt=G.prompts[0];
  const pending=prompt&&!(prompt.t==='block'&&top);
  const moment=!pending&&top&&!G.opPause&&momentOpen(top);
  const seat=G.over||G.fault?null:moment?G.priority.seat:owner();
  const effect=seat!=null&&!pending&&G.players[seat]?.tr[0];
  const kind=seat==null?null:pending?'prompt':effect?'effect':moment?'moment':top?'stack':stopNow()?'stop':'main';
  const step=prompt?.step||(prompt?.t==='nun'?'untap':G.step||'pregame');
  const ref=pending?prompt:effect||top||stopNow()||G;
  const open=moment?[seat]:openSeats();
  // what the others in a shared window do leaves this player's number alone, unless something was put on the stack
  const key=[seat,kind,step,G.turns,...(kind==='stop'&&sharedStop()||pending&&sharedPrompt(prompt)?[G.prioritySeq]:[G.ev,G.priority?.seq])].join('|');
  for(const k of lastDecision.keys())if(k!==seat&&!open.includes(k))lastDecision.delete(k);
  let d=lastDecision.get(seat);
  if(!d||d.ref!==ref||d.key!==key)lastDecision.set(seat,d={ref,key,id:seat==null?null:++decisionSerial});
  return {step,activeSeat:G.active>=0?G.active:null,decisionId:d.id,decisionSeat:seat,
    prioritySeat:kind==='prompt'||kind==='effect'?null:seat};
}
function invalidateDecision(seat){if(seat==null)lastDecision.clear();else lastDecision.delete(seat)}
// In combat everyone who may respond is asked at the same time, and so are all players who can block. Before the game
// everyone chooses an opening hand at the same time. sharedPrompt: which prompts are open together with this one.
const PRE_GAME=['mull','bottom'],sharedPrompt=P=>P.t==='block'?x=>x.t==='block':PRE_GAME.includes(P.t)?x=>PRE_GAME.includes(x.t):null;
const sharedStop=()=>{const t=stopNow();return t&&!t.ord&&(combatStop()||G.tasks[1]?.t==='decl')?t:null}; // decl: the attack waits for this stop; ord: someone holds the game here, turn order
const combatStop=()=>{const t=stopNow();return!!t&&(t.k===4||!!G.cb)};
// the button that passes for the combat, with the next own stop it would end at
const nextHold=()=>{const c=(G.cstop?.[HU]||0)&-2*(stopNow()?.cs||1),n=c&2?'before damage':c&4?'after damage':'';
  return n?'Pass until '+n:'Pass for this combat'};
function openSeats(){
  const o=owner(),P=G?.prompts[0];if(o==null)return[];
  const here=k=>G.players[k]&&!G.players[k].ai&&!G.players[k].dead;
  if(P&&!(P.t==='block'&&G.stack.length)){
    const same=sharedPrompt(P);if(!same)return[o];
    const n=G.prompts.findIndex(x=>!same(x)),L=(n<0?G.prompts:G.prompts.slice(0,n)).map(x=>x.h??0).filter(here);
    return L.length?L:[o]}
  const t=sharedStop();
  return t&&!G.players.some(q=>here(q.i)&&q.tr.length)?t.w.filter(here):[o]}
// The whole interface reads the first prompt and the first seat of a stop. This puts the seat's own one there;
// returns how to undo it.
function faceTo(seat){
  if(!openSeats().includes(seat)||owner()===seat)return()=>{};
  const P=G.prompts,t=stopNow(),same=P[0]&&!(P[0].t==='block'&&G.stack.length)&&sharedPrompt(P[0]);
  if(same){const old=[...P],k=P.findIndex(x=>same(x)&&(x.h??0)===seat);P.unshift(...P.splice(k,1));return()=>P.splice(0,P.length,...old)}
  const old=t.w;t.w=[seat,...old.filter(k=>k!==seat)];return()=>{t.w=old}}
function owner(){
  if(!G||G.over||G.fault||G.opPause)return null; // opPause: the operator (server/operator.js) has stopped the game
  if(G.prompts.length){const P=G.prompts[0];if(!(P.t==='block'&&G.stack.length))return P.h??0}
  const n=G.players.length,a=Math.max(0,G.active);
  for(let k=0;k<n;k++){const q=G.players[(a+k)%n];if(!q.ai&&!q.dead&&q.tr.length)return q.i}
  const it=G.stack.at(-1);
  if(it) return G.priority?.id===it.id && G.priority?.wait==='stack' ? G.priority.seat : null;
  const st=stopNow();if(st)return st.w[0]; // a player's stop at this phase
  if(G.mine)return G.mine-1;
  return null}
const onlineIds=()=>new Set((ON.room?.seats||[]).filter(s=>s.online).map(s=>s.id));
// a command to the server; the next view shows its result (or an error explains why it was refused)
function netSend(n,a){if(ON.ws?.readyState!==1){U.note='No connection to the server right now.';return render()}if(n!=='stops'&&G.priority?.wait && G.stack.length) a={...a,windowSeq:G.priority.seq};
  if(!['back','stops','unpeek'].includes(n))a={decisionId:G.decisionId,...a};
  if(n!=='stops')NET.wait=true;ON.ws.send(JSON.stringify({t:'act',n,a}));render()} // your stops are a setting, not a move: the table stays usable
const netOff=()=>{NET.spec=false;NET.srv=false;NET.wait=false;NET.seq=0;NET.fin=false;clearTimeout(timer)};
// the host deals: the server builds the game from the decks at the table; this browser only looks up unknown cards first
async function netDeal(m){
  const deal=ON.deal={}; // the table may go back to the lobby while cards are looked up
  const miss=[...new Set((Array.isArray(m.unknown)?m.unknown:[]).filter(n=>typeof n==='string'&&n.length<=150))];
  // wait for a lookup that is already running (it would skip ours), and try once more if Scryfall failed
  for(let k=0;k<2&&miss.some(n=>!find(n));k++){for(let n=0;lst.busy&&n<100;n++)await pause(200);await learnNew(miss.filter(n=>!find(n)));if(lst.off)for(const n of miss)tried.delete(norm(n))}
  const want=new Set(miss.map(norm)),nm=e=>e.n??e.j?.f?.[0]?.name??'';
  if(ON.deal!==deal)return;
  onSend({t:'deal',learned:LV.filter(e=>want.has(norm(nm(e))))})}
// a view from the server: show it from our own seat; keep what the player is doing unless the view makes it moot
async function netGot(m){
  const g=m.g;if(!g?.players||!g.net||!Number.isInteger(m.seat))return;
  // cards the host looked up arrive with the view: learn them here instead of asking Scryfall and waiting
  if(Array.isArray(g.lrn)){const nw=new Set();for(const e of g.lrn)try{const nm=e.t==='cl'?e.n:e.j?.f?.[0]?.name;if(typeof nm!=='string'||(e.t==='cl'?!nw.has(norm(nm)):find(nm)))continue;teach(e,1);nw.add(norm(nm))}catch{}if(nw.size)DK={}}delete g.lrn;
  const miss=[...new Set(g.players.flatMap(p=>[...p.lib,...p.hand,...p.bf,...p.gy,...p.ex,...p.cmd,...(p.ph||[])]).concat(g.stack.map(s=>s.c)).map(i=>i?.k).filter(k=>k&&!find(k)))];
  if(miss.length){for(let n=0;lst.busy&&n<50;n++)await pause(200);await learnNew(miss)}
  if(m.seq<=NET.seq&&NET.srv)return; // an older view that arrived late
  const changed=G?.decisionId!==g.decisionId;
  if(changed&&U.view==='game'){if(U.sel!=null&&U.tpin==null&&!NET.wait&&!U.mode&&where(U.sel)?.z==='bf')U.tpin=U.sel; // open card details stay open
    U.picks=[];U.blk=null;U.mode=null;U.sel=null}
  const mine=NET.wait;NET.seq=m.seq;NET.wait=false;NET.srv=true;ON.busy=false;clearTimeout(timer);
  // my blocks so far exist only here until I confirm them
  if(!changed&&!mine&&G?.prompts[0]?.t==='block'&&owner()===HU&&g.cb&&G.cb)for(const k in G.cb.bl){
    const own=G.cb.bl[k].filter(id=>byId(id)?.c===HU);if(own.length)g.cb.bl[k]=[...new Set([...(g.cb.bl[k]||[]),...own])]}
  if(!g.over)NET.fin=false; // the operator can take back the last step of a game
  G=g;NET.spec=m.seat<0;HU=NET.spec?0:m.seat;undo=[]; // a spectator sees the table from the first seat, without its hand
NET.clk=g.clock?{s:g.clock.s,end:Date.now()+g.clock.left}:null;
  if(U.view!=='game'){U=U0();scrollTo(0,0)}
  const mw=g.stack.at(-1);U.mwEnd=mw?.mwl!=null?Date.now()+mw.mwl:null;U.mwTot=mw?.mwt||Math.max(1000*(+g.mom?.[m.seat]||0),mw?.mwl||0);
  {const it=g.stack.at(-1);if(U.view==='game'&&it?.shw&&it.p!==HU&&it.c?.id!==NET.fxId&&!needMe(it)){NET.fxId=it.c?.id;try{fxToast(it)}catch{}}} // someone else's spell or ability: a short animation
  loadImg(); // cards other players reveal later (cast, played, discarded) need their images too
  if(U.view==='game'){const D=U.dlg,M=U.mode;
    if(D&&!(D.z==='log'||D.z==='lib'&&D.p===HU&&G.pk?.[HU]!=null||!changed&&!mine&&!D.fx&&!D.sv&&D.z!=='pick'))U.dlg=null;
    if(U.sel!=null&&(mine||!where(U.sel)))U.sel=null;
    if(M){const t=M.t&&M.t.id>=0&&ME().tr.find(x=>x.id===M.t.id);if(mine||M.k==='cost'&&changed||M.t&&M.t.id>=0&&!t)U.mode=null;else if(t){M.t=t;M.f=t.f;if(M.k==='pk')M.sp=multi(t)}}}
  netGo()}
// what this browser shows now: the player's own decision, or the table while others decide
function netGo(){
  clearTimeout(timer);U.hv=null;if(!G)return;
  if(G.fault){U.wait='paused';U.run=null;return render()}
  if(G.over){if(!NET.fin){NET.fin=true;finish()}U.wait='over';return render()}
  if(!NET.spec&&!NET.wait&&momentMine()){U.wait='moment';U.run=null;return render()}
  if(NET.spec||NET.wait||owner()!==HU){U.wait=null;U.run=null;return render()}
  const p=ME(),t=p.tr[0],P=G.prompts[0];
  if(P&&!(P.t==='block'&&G.stack.length)){U.wait='prompt';return render()}
  if(t){
    if(U.mode||U.dlg?.sv||U.dlg?.fx){U.wait='ask';return render()}
    const k=ask(t);U.ask=k;U.run={id:t.id};
    if(k==='-')return cmd('trdrop',{t:t.id,g:1});
    if(!k)return cmd('tr',{t:t.id}); // the server leaves these to us only when it sees a choice we don't (e.g. muted prompts)
    if(k==='tgt'){U.mode={k:'tgt',t,f:t.f,n:t.n};U.sel=null;if(isGy(t.f))U.dlg={z:'pick'};
      if((t.f.op==='F'&&t.f.a[0]==='C'||t.f.op==='mc')&&t.f.me==null){U.mode.st='me';if(!p.bf.some(i=>okT(i))){U.mode=null;return cmd('trdrop',{t:t.id})}}}
    if(k==='multi'){U.mode={k:'pk',t,f:t.f,n:t.n,ids:[],sp:multi(t)};U.sel=null}
    if(k==='mo'){const x=t.f.a[0];U.mode={k:'mo',t,ids:[],mx:t.f.a[1]?+x:Math.min(+x||1,t.opts.length)};U.sel=null}
    U.wait='ask';return render()}
  U.run=null;const it=G.stack.at(-1);
  U.wait=it&&G.priority?.wait==='stack'?'stack':stopNow()?.w[0]===HU?'stop':G.mine?'main':null;render()}
// the bar above the table: whose turn, and leaving the game
function netBar(){
  let b=$('#netbar');const de=document.documentElement.style;if(!G?.net||U.view!=='game'){if(b){b.remove();de.removeProperty('--nbh')}chatPanel();operPanel();return}
  if(!b){b=document.createElement('div');b.id='netbar';b.setAttribute('aria-live','polite');document.body.prepend(b);b.addEventListener('click',e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a&&H[a])H[a]()})}
  const o=owner(),nm=k=>k===o&&o!==HU&&G.open?.length>1?G.open.map(j=>esc(G.players[j]?.name||'?')).join(', '):esc(G.players[k]?.name||'?'),off=o!=null&&!onlineIds().has(G.net.ids[o]);
  const op=G.op!=null&&G.players[G.op]?[G.op,...(G.subs||[])].map(k=>esc(G.players[k].name)).join(', '):null;
  const t=G.opPause?`<b>Paused by the operator</b>${opMine()?'':` (${op})`}`:G.fault?'Game paused ('+esc(G.fault)+')':G.over?(onHost()?'The game is over.':`The game is over. ${esc(ON.room?.seats.find(s=>s.id===ON.room.host)?.name||'The host')} can open the table again.`)
    :NET.spec?`<b>You are watching.</b> ${o!=null?`Waiting for ${nm(o)}. `:''}You get a seat when this game is over.`
    :G.players[HU]?.away?`<b>${G.players[HU].away===3?'The operator has handed your seat to the computer.':G.players[HU].away===2?'Your connection was lost.':'Your time ran out.'}</b> The computer is playing for you.`+' <button class="b s p" data-a="netback">Take my seat back</button>'
    :NET.wait?'Sending …':o===HU?'<b>Your decision</b>':o!=null?`Waiting for <b>${nm(o)}</b>${off?' (connection lost, the seat is kept for a while)':''} …`:'The computer opponents are playing …';
  const ck=NET.clk&&NET.clk.s===o&&!G.over&&!NET.wait&&!G.players[HU]?.away?Math.max(0,Math.ceil((NET.clk.end-Date.now())/1000)):null;clearTimeout(NET.tk);if(ck!=null&&ck>0)NET.tk=setTimeout(netBar,1000);
  b.className=o!=null&&isMe(o)?'me':'';
  b.innerHTML=`<span>Online · table ${esc(G.net.code||ON.room?.code||'')}</span><span class="nt">${t}${ck!=null?` <span class="${ck<=20?'bad':'dim'}" title="Time for this decision; after that the computer plays for ${o===HU?'you':nm(o)}">${Math.floor(ck/60)}:${String(ck%60).padStart(2,'0')}</span>`:''}</span>${op!=null?`<span class="optag${opMine()?' me':''}">Operator: ${op}</span>`:''}${onHost()&&!NET.spec||opMay()?`<button class="b s${OPER.open?' p':''}" data-a="operator" aria-expanded="${OPER.open}">Operator</button>`:''}${onHost()?(G.over?'<button class="b s p" data-a="onend">Back to the table</button>':'<button class="b s" data-a="onstop">End game</button>'):''}<button class="b s${ON.chOpen?' p':''}" data-a="chtoggle" aria-expanded="${!!ON.chOpen}">Chat${ON.unread?` <span class="tag">${ON.unread}</span>`:''}</button><button class="b s" data-a="onquit">Leave</button>`;de.setProperty('--nbh',b.offsetHeight+'px');if(scrollY)scrollTo(0,0);chatPanel();operPanel()}
// what someone who is only watching may click: look at cards, zones, the log and the menu
const NETVIEW=new Set(['onstop','ft','sel','zone','dclose','pl','more','close','showlog','noop','onend','onquit','lands','setup','again','onagain','netback','chtoggle','pHelp','pFull','fbOpen']);
// only the player whose decision it is can act; everyone else (and that player while a command is on its way) watches
const netWatch=()=>!!(G?.net&&U.view==='game'&&(NET.spec||!NET.srv||NET.wait||G.over||owner()!==HU&&!momentMine()));

Object.assign(H,{
  lobEmpty(d){S.seats[+d.j]='';save();render()},
  ontab(d){ON.tab=d.k;LS.set('ontab',d.k);ON.err='';render()},
  onsrvgo(){let v=($('#onsrv')?.value||'').trim();if(!v){ON.err='Enter the address the server shows, e.g. http://192.168.1.20:8080';return render()}
    if(!/^https?:\/\//i.test(v))v='http://'+v;let u;try{u=new URL(v)}catch{ON.err='That is not a web address.';return render()}
    LS.set('onsrv',u.origin);if(!u.search&&u.pathname==='/')u.search='?online';location.href=u.href},
  onnew(){onGo({t:'create'})},
  onjoin(){const c=ON.code.trim().toUpperCase();if(!/^[A-Z0-9]{6}$/.test(c)){ON.err='The code has 6 letters and digits.';onDraw();return $('#onc')?.focus()}onGo({t:'join',code:c})},
  onleave(){onSend({t:'leave'})},
  onback(){const l=LS.get('onlast',null);if(!l?.tok)return;onSS.set(l.tok);ON.fresh=null;const w=ON.ws;ON.ws=null;w?.close(1000);ON.st='off';onConnect()},
  onforget(){LS.del('onlast');onDraw()},
  onagain(){ON.rematch=true;render()}, // ready for the next game as soon as the host takes the table back
  onready(){const me=onMeSeat();onDeckSync();onSend({t:'ready',on:!me?.ready})},
  onaip(d){ON.aiP=d.p;ON.aiD='r';onDraw()},
  onaddai(){if(ON.acct&&ON.cat){const P=ON.aiP;if(P==null)return;const v=$('#onaid')?.value||'r';onSend({t:'addai',pick:v==='r'?{random:P==='std'?'std':+P}:{deck:+v}});return}const k=$('#onaik')?.value;if(!onDeckOk(k)){ON.err='This deck has fewer than 40 cards.';return onDraw()}onSend({t:'addai',name:dname(k).split(',')[0].slice(0,24),label:dname(k).slice(0,80),text:deckText(k),c:S.lists[k]?.c||null})},
  ondelai(d){onSend({t:'delai',i:+d.i})},
  onstart(){if(onWhy())return;onDeckSync();ON.busy=true;ON.err='';onSend({t:'start',opts:{lvl:S.lvl||'1',mull:S.mull||'cmd',stop:S.stop||'smart',clock:S.clock||'180'}});onDraw()},
  onend(){onSend({t:'end'})},
  async onlogout(){if(G?.net&&!G.over&&!confirm('Log out? Your seat is played by the computer from then on.'))return;onClose();try{await fetch('/api/logout',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})}catch{}location.replace('/login')},
  onstop(){if(confirm('End this game for everyone and go back to the table?'))onSend({t:'end'})},
  netback(){netSend('back',{})},
  chtoggle(){ON.chOpen=!ON.chOpen;if(ON.chOpen)ON.unread=0;netBar()},
  chsend(){chatSend($('#onl .chin'))},
  onquit(){if(!G?.over&&!NET.spec&&!confirm('Leave this online game? Your seat is played by the computer from then on.'))return;netOff();onSend({t:'leave'});G=null;U.view='setup';ON.tab='online';netBar();render()},
  async oncopy(){const l=$('#onlink');if(!l)return;try{await navigator.clipboard.writeText(l.value);const b=$('[data-a=oncopy]');if(b)b.textContent='Copied'}catch{l.focus();l.select()}}});
app.addEventListener('input',e=>{const t=e.target;if(t.id==='onsrv'){ON.srv=t.value;return}if(t.id==='onaiq'){ON.aiQ=t.value;onDraw();return}if(t.id==='onc'){const v=t.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);if(v!==t.value)t.value=v;ON.code=v}else if(t.id==='onn')ON.name=t.value});
app.addEventListener('change',e=>{const t=e.target;if(t.id==='onaik'){ON.ai=t.value;return}if(t.id==='onaid'){ON.aiD=t.value;return}if(t.id!=='onn')return;const n=t.value.replace(/\s+/g,' ').trim().slice(0,24);ON.name=n;LS.set('onname',n);if(ON.room&&n)onSend({t:'hello',name:n})});
// lobby options as button rows (seg in ui-setup.js): no redraw, the browser shows the choice itself
app.addEventListener('change',e=>{const t=e.target;if(t.dataset.c==='seg'){S[t.name]=t.value;save()}});
// the small "More" menus close as soon as something else is clicked
document.addEventListener('click',e=>{for(const d of document.querySelectorAll('.lobm[open]'))if(!d.contains(e.target))d.open=false});
app.addEventListener('focusin',e=>{if(e.target.id==='onaiq')onCat()});
app.addEventListener('keydown',e=>{if(e.key!=='Enter')return;if(/^pt[pq]$/.test(e.target.id)){e.preventDefault();$('.pts [data-a=pt]')?.click();return}if(e.target.classList?.contains('chin')){e.preventDefault();chatSend(e.target)}else if(e.target.id==='onsrv'){e.preventDefault();H.onsrvgo()}else if(e.target.id==='onc'){e.preventDefault();H.onjoin()}else if(e.target.id==='onn'&&!ON.room){e.preventDefault();ON.code?H.onjoin():H.onnew()}});
// the online tab is offered only if this page's server answers /healthz (GitHub Pages and a file opened from disk do not)
(async()=>{if(!/^https?:$/.test(location.protocol))return;
  let j;try{const r=await fetch(new URL('healthz',location.href),{cache:'no-store'});j=r.ok&&await r.json();if(j?.status!=='ok')return}catch{return}
  ON.avail=true;if(j.user&&typeof j.user.name==='string'){ON.acct={name:j.user.name,admin:!!j.user.admin};DSYNC.start?.()}ON.lan=Array.isArray(j.lan)?j.lan.filter(x=>typeof x==='string'&&/^[\d.]+$/.test(x)):null;const sp=new URLSearchParams(location.search),q=sp.get('table');if(sp.has('online'))ON.tab='online';
  if(q&&/^[A-Za-z0-9]{6}$/.test(q)){ON.code=q.toUpperCase();ON.tab='online'}if(q||sp.has('online'))history.replaceState(null,'',location.pathname);
  if(onSS.get()){ON.tab='online';onConnect()}if((U.view==='setup'||U.view==='home'||U.view==='settings')&&$('.setup'))render()})();
