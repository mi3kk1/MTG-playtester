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
  idb(st=>st.get('img')).then(b=>b instanceof Blob&&b.size<=5*1024*1024?useBlob(b):false).then(x=>{if(x&&S.mat==='own'&&U.view==='game')render()}).catch(()=>{});

  // ---- log with card pictures: a card is shown when its name appears in the line and the card is visible to this seat
  let nm=null,nmKey='';
  function names(){
    const key=G.lc+'|'+G.players.map(p=>p.bf.length+'.'+p.gy.length+'.'+p.ex.length+'.'+p.hand.length).join(',')+'|'+G.stack.length;
    if(key===nmKey&&nm)return nm;nmKey=key;const M=new Map();
    const add=i=>{if(!i||i.id==null||i.id<0||i.k===HIDK)return;const c=card(i);if(!c?.n||c.n.length<3)return;for(const n of[c.n,c.n.split(',')[0]])if(n.length>=3&&!M.has(n))M.set(n,i)};
    for(const p of G.players){for(const z of['bf','gy','ex','cmd'])for(const i of p[z]||[])add(i);if(p.i===HU)for(const i of p.hand)add(i)}
    for(const s of G.stack)add(s.c);
    nm=[...M.entries()].sort((a,b)=>b[0].length-a[0].length);return nm}
  const cardIn=s=>{let best=null,at=1e9;for(const[n,i]of names()){const k=s.indexOf(n);if(k>=0&&k<at){at=k;best=i}}return best};
  function logPanel(){
    const B0=blocks(G.log.slice(-80)).slice(-3).reverse();
    const line=l=>{const i=cardIn(l.s);return`<div class="tl ${bad(l.k)}">${i?`<span class="tth">${cardEl(i,{a:'noop'})}</span>`:'<span class="tth tno" aria-hidden="true"></span>'}<span>${esc(l.s)}</span></div>`};
    return`<section class="tlog" aria-label="Log"><div class="tlh"><b>Log</b>${TB('showlog','All turns','aria-label="Open the whole log"')}</div><div class="tlb">${B0.map((b,k)=>`<details${k?'':' open'}><summary>${esc(b.t)}</summary>${b.S.map(x=>`<div class="tlp">${esc(pn(x.p))}</div>`+x.L.map(line).join('')).join('')||'<p class="dim">Nothing happened.</p>'}</details>`).join('')||'<p class="dim">No turn yet.</p>'}</div></section>`}
  function stackPanel(){
    if(!G.stack.length)return'';const S0=[...G.stack].reverse();
    return`<section class="tstk" aria-label="Stack"><div class="tlh"><b>Stack</b><span class="dim">top first</span></div>${S0.slice(0,5).map(it=>{const p=G.players[it.p];return`<div class="tsr${it.p===HU?' me':''}"><span class="tth">${cardEl(it.c,{a:'noop'})}</span><span><b>${esc(card(it.c).n)}</b><small>${it.p===HU?'You':esc(p?.name||'')}</small></span></div>`}).join('')}${S0.length>5?`<p class="dim">and ${S0.length-5} more</p>`:''}</section>`}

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
  function fan(){const H=[...document.querySelectorAll('.game .hand>.c,.game .hand>.xpk')],n=H.length,m=(n-1)/2;
    H.forEach((e,k)=>{e.style.setProperty('--fr',((k-m)*Math.min(1.2,8/n)).toFixed(2)+'deg');e.style.setProperty('--fy',(Math.abs(k-m)**1.6*Math.min(1.2,8/n)).toFixed(1)+'px')})}

  // ---- playmat choice, added to the menu
  function matMenu(){const e=$('#pop');if(!U.more||!e||e.querySelector('#tmat'))return;
    const v=matOk(S.mat)?S.mat:'teal';
    e.querySelector('label')?.insertAdjacentHTML('beforebegin',`<label>Playmat<select id="tmat" data-c="tmat">${MATS.map(([k,t])=>`<option value="${k}"${v===k?' selected':''}${k==='own'&&!matUrl?' disabled':''}>${t}</option>`).join('')}</select></label><label class="b tfile">Use your own picture (PNG, JPEG or WebP, up to 5 MB)<input type="file" data-c="tmatf" accept="image/png,image/jpeg,image/webp"></label><p class="dim">The picture stays in this browser and is not sent to anyone.</p>`);
    place()}
  app.addEventListener('change',e=>{const t=e.target,c=t.dataset?.c;
    if(c==='tmat'){if(matOk(t.value)&&(t.value!=='own'||matUrl)){S.mat=t.value;save()}render()}
    else if(c==='tmatf'){const f=t.files?.[0];t.value='';matFile(f)}});

  let lastG=null;
  function deco(){
    if(G!==lastG){lastG=G;zp=null}
    const g=$('.game'),me=ME();g.classList.add('tw');g.classList.toggle('myturn',G.active===HU);
    const m=matOk(S.mat)?S.mat:'teal';g.dataset.mat=m==='own'&&!matUrl?'teal':m;if(m==='own'&&matUrl)g.style.setProperty('--matimg',`url("${matUrl}")`);
    foeExtras();
    $('.game .det')?.insertAdjacentHTML('afterend',`<div class="tside">${stackPanel()}${logPanel()}</div>`);
    const st=$('.game .st');st?.insertAdjacentHTML('beforebegin',marks(me)+mana(me));
    fan();fitAll();arrows();place();matMenu();
    if(zp!=null)zoom()}
  const render1=render;
  render=function(){render1();try{if(on())deco();else{zp=null}}catch(e){console.error(e)}};
  WQ.addEventListener('change',()=>{if(U.view==='game')render()});
  return{on}
})();
