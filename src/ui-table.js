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
  const cardIn=s=>{for(const p of G.players)if(p.name)s=s.replace(new RegExp(reEsc(p.name)+'(?!,)','g'),m=>' '.repeat(m.length));
    let best=null,at=1e9;for(const[n,i]of names()){const k=s.indexOf(n);if(k>=0&&k<at){at=k;best=i}}return best};
  function logPanel(){
    const B0=blocks(G.log.slice(-80)).slice(-3).reverse().map(lnew);
    const line=l=>{const i=cardIn(l.s);return`<div class="tl ${bad(l.k)}">${i?`<span class="tth">${cardEl(i,{a:'noop'})}</span>`:'<span class="tth tno" aria-hidden="true"></span>'}<span>${esc(l.s)}</span></div>`};
    return`<section class="tlog" aria-label="Log"><div class="tlh"><b>Log</b>${TB('showlog','All turns','aria-label="Open the whole log"')}</div><div class="tlb">${B0.map((b,k)=>`<details${k?'':' open'}><summary>${esc(b.t)}</summary>${b.S.map(x=>`<div class="tlp">${esc(pn(x.p))}</div>`+x.L.map(line).join('')).join('')||'<p class="dim">Nothing happened.</p>'}</details>`).join('')||'<p class="dim">No turn yet.</p>'}</div></section>`}
  // ---- the stack: spells, copies and triggered abilities on it (top first), then your own effects that wait to be done
  function stackPanel(){
    const T=ME().tr||[],S0=[...G.stack].reverse();if(!S0.length&&!T.length)return'';
    // one compact line per entry; equal entries next to each other are counted instead of repeated
    const G0=[];for(const it of S0){const r=stRow(it),k=[it.p,it.c.k,kind(it),r.w].join('|'),l=G0.at(-1);if(l&&l.k===k)l.n++;else G0.push({k,it,r,n:1})}
    const R=G0.map(({it,r,n},x)=>`<div class="tsr${x?'':' top'}${r.mine?' me':hits1(it)?' bd':''}${r.lost?' lost':''}" data-sid="${it.id}"><span class="tth">${cardEl(it.c,{a:'noop'})}</span><span><b>${esc(r.c.n)}${n>1?` <em>×${n}</em>`:''}</b><small>${kind(it)} · ${r.mine?'You':esc(r.p?.name||'')}</small><i>${esc(r.w)}</i></span></div>`);
    const W=T.map(t=>`<div class="tsr me wt"><span class="tth">${cardEl({...t.src,id:-9-t.id},{a:'noop'})}</span><span><b>${esc(t.n)}${t.k>1?' ×'+t.k:''}</b><small>Your ability, waiting</small><i>${esc(cap(fxTn(t.f,tnum(t))||'Effect'))}</i></span></div>`);
    return`<section class="tstk${S0.length+T.length>2?' big':''}" aria-label="Stack"><div class="tlh"><b>Stack${S0.length>1?' · '+S0.length:''}</b><span class="dim">top resolves first</span></div>${R.join('')}${W.length?`<p class="tlp">Waiting for you</p>${W.join('')}`:''}</section>`}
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
  function foeExtras(){
    for(const e of document.querySelectorAll('.game .foe[data-pl]')){const p=G.players[+e.dataset.pl];if(!p)continue;
      if(G.active===p.i&&!p.dead){const b=e.querySelector('.hd b');b?.insertAdjacentHTML('afterend','<span class="trn">Taking turn</span>')}
      if(!p.dead)e.insertAdjacentHTML('beforeend',`<div class="tfb">${ch(`Library ${p.lib.length}`)}${TB('zone',`Graveyard ${p.gy.length}`,`data-p="${p.i}" data-z="gy"`)}${TB('zone',`Exile ${p.ex.length}`,`data-p="${p.i}" data-z="ex"`)}</div>`)}}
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
  function fieldSize(){const f=$('.game .fld'),z=+tz();if(!f||z<=1.01)return;const s0=parseFloat(f.style.getPropertyValue('--s'))||1;
    for(let s=Math.min(1.05*z,2);s>s0;s-=.05){f.style.setProperty('--s',s.toFixed(2));if(f.scrollHeight<=f.clientHeight+1&&f.scrollWidth<=f.clientWidth+1)return}f.style.setProperty('--s',s0)}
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
  function matMenu(){const e=$('#pop');if(!U.more||!e||e.querySelector('#tmat'))return;
    e.querySelector('label')?.insertAdjacentHTML('beforebegin',matControls()+'<p class="dim">Your own picture stays in this browser and is not sent to anyone.</p>');place()}
  function setupOpts(){const o=$('.setup .opts');if(!o||o.querySelector('#tmat'))return;o.insertAdjacentHTML('beforeend',matControls())}
  app.addEventListener('change',e=>{const t=e.target,c=t.dataset?.c;
    if(c==='tlook'){S.look=t.value==='classic'?'classic':'glass';save();U.more=0;render()}
    else if(c==='tmat'){if(matOk(t.value)&&(t.value!=='own'||matUrl)){S.mat=t.value;save()}render()}
    else if(c==='tmatf'){const f=t.files?.[0];t.value='';matFile(f)}});
  // the look and playmat choices live on the settings page of the main menu (ui-menu.js) and in the game menu

  let lastG=null;
  function deco(){
    if(G!==lastG){lastG=G;zp=null}
    const g=$('.game'),me=ME();g.classList.add('tw');g.classList.toggle('myturn',G.active===HU);
    foeExtras();
    $('.game .det')?.insertAdjacentHTML('afterend',`<div class="tside">${stackPanel()}${logPanel()}</div>`);
    const st=$('.game .st');st?.insertAdjacentHTML('beforebegin',marks(me)+mana(me));
    // the detail area at rest stays empty: what happened is in the side log
    $('.game .det #ev')?.remove();
    $('.game .det .neu')?.remove();
    // top card of the library: only to look at -> it lies face up on the library pile; playable from there -> it shares the commander column
    {const cz=$('.game .cz'),t=me.lib[0],c=t&&cz?.querySelector(`.c[data-id="${t.id}"]`);if(c){c.nextElementSibling?.tagName==='SPAN'&&c.nextElementSibling.remove();if(stat(me,'tp').length&&topOk(me,t)){const pl=$('.game .piles .pile.zlib');if(pl){const w=document.createElement('div');w.className='ptopw';const lb=pl.querySelector('span')?.offsetHeight||19,hh=pl.offsetHeight-lb-2;w.style.cssText=`left:${pl.offsetLeft}px;top:${pl.offsetTop}px;width:${pl.offsetWidth}px;height:${hh}px`;c.style.setProperty('--w',Math.min(pl.offsetWidth,hh/1.3934)+'px');w.insertAdjacentHTML('beforeend',`<b class="ptc">${me.lib.length}</b>`);c.title+=' (top of your library, you may play it)';w.append(c);pl.after(w)}else c.remove()}else c.remove()}}
    {const L=[...document.querySelectorAll('.game .det .sr[data-st]')];if(L.length>1){for(const e of L.slice(1))e.remove();const h=$('.game .det h2');if(h&&h.textContent==='Order')h.textContent='Top of the stack'}}
    fitAll();fieldSize();fan();foeSize();arrows();place();matMenu();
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
      e.insertAdjacentHTML('beforeend',`<span class="tdef${a.def===HU?' you':''}">→ ${a.def===HU?'You':esc(d.name)}</span>`)}
    // the card the shown stack entry comes from gets a thin outline instead of an arrow into the side panels
    for(const e of document.querySelectorAll('.c.tsrc'))e.classList.remove('tsrc');
    {const it=U.hst!=null&&G.stack.find(s=>s.id===U.hst)||G.stack.at(-1);const e=it&&byId(it.c.id)&&elOf({id:it.c.id});if(e&&e.classList.contains('c'))e.classList.add('tsrc')}const l=$('#life');if(!l)return;l.querySelector('.thl')?.remove();l.classList.toggle('thit',me.length>0);
    if(me.length){const c=me[0].c;l.style.setProperty('--hc',isDark()?{[RED]:'#ff8a66',[GRN]:'#5fd3bd',[GLD]:'#f0c04a',[GRY]:'#a9bcb6'}[c]||c:c);
      l.insertAdjacentHTML('beforeend',`<span class="thl">${esc([...new Set(me.map(r=>r.l).filter(Boolean))].join(' · ')||'targets you')}</span>`)}else l.style.removeProperty('--hc')};
  const render1=render;
  render=function(){try{look()}catch(e){console.error(e)}render1();try{if(on())deco();else{zp=null}}catch(e){console.error(e)}};
  WQ.addEventListener('change',()=>render());
  let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(look,100)});look();
  return{on,matControls}
})();
