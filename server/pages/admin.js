// Script of server/pages/admin.html, served as /admin.js: the pages allow no inline scripts (Content-Security-Policy).
(()=>{
const $=id=>document.getElementById(id);
const when=t=>t?new Date(t).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'–';
const say=(t,ok)=>{const m=$('msg');m.textContent=t||'';m.className=ok?'good':'bad'};
async function post(path,body={}){
  try{const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),credentials:'same-origin',cache:'no-store'});
    if(r.status===401||r.status===404){location.replace('/login?next=/admin');return{}}
    let j={};try{j=await r.json()}catch{}return{ok:r.ok,...j}}
  catch{return{ok:false,error:'The server cannot be reached.'}}}
// table rows are built with textContent only: names and notes come from other people
const cell=(tr,t,cls)=>{const td=document.createElement('td');if(t instanceof Node)td.append(t);else td.textContent=t;if(cls)td.className=cls;tr.append(td);return td};
const btn=(t,cls,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=t;if(cls)b.className=cls;b.addEventListener('click',fn);return b};
const span=(t,cls)=>{const s=document.createElement('span');s.textContent=t;if(cls)s.className=cls;return s};
const showLink=p=>{$('out').value=location.origin+p;$('outrow').hidden=false;$('out').select()};
const size=b=>b==null?'–':b<1024?b+' B':b<1048576?(b/1024).toFixed(1)+' KB':b<1073741824?(b/1048576).toFixed(1)+' MB':(b/1073741824).toFixed(1)+' GB';
const el=(tag,cls,t)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t!=null)e.textContent=t;return e};
let ST={},DK=[];

async function load(){
  const r=await post('/api/admin/state');if(!r.ok){if(r.error)say(r.error);return}
  ST=r;tiles(r);settings(r);$('fbn').textContent=String(r.feedbackOpen||0);$('fbn').hidden=!r.feedbackOpen;
  if(!$('days').options.length)for(let d=1;d<=r.inviteDays.max;d++)if([1,2,3,7,14].includes(d))$('days').append(new Option(d+(d===1?' day':' days'),d,d===r.inviteDays.def,d===r.inviteDays.def));
  const U=$('users');U.replaceChildren();
  const use=new Map((r.usage?.accounts||[]).map(a=>[a.uid,a]));
  for(const u of r.users){const tr=document.createElement('tr');const us=use.get(u.id)||{decks:0,bytes:0};
    const n=document.createElement('span');n.append(span(u.name));if(u.admin)n.append(span('admin','tag'));cell(tr,n);
    cell(tr,u.disabled?'disabled':u.locked?'locked (wrong passwords)':'active',u.disabled||u.locked?'bad':'');
    cell(tr,String(us.decks),'num');cell(tr,size(us.bytes),'num');
    cell(tr,when(u.last_login));cell(tr,String(u.sessions),'num');
    const a=cell(tr,'','act');
    if(!u.admin){
      a.append(btn(u.disabled?'Enable':'Disable','sec',async()=>{if(!u.disabled&&!confirm(`Disable ${u.name}? They are logged out at once.`))return;await post('/api/admin/disable',{id:u.id,on:!u.disabled});load()}));
      a.append(btn('New password link','sec',async()=>{const x=await post('/api/admin/reset',{id:u.id});if(x.path){showLink(x.path);say(`Link for ${u.name} to set a new password, valid 24 hours.`,true)}}));
      if(u.sessions)a.append(btn('Log out','sec',async()=>{await post('/api/admin/logout',{id:u.id});load()}));
      a.append(btn('Delete','warn',async()=>{if(!confirm(`Delete the account ${u.name} and ${us.decks===1?'its deck':`its ${us.decks} decks`} for good?`))return;await post('/api/admin/delete',{id:u.id});load();loadDecks()}));
    }
    U.append(tr)}
  const I=$('invites');I.replaceChildren();
  if(!r.invites.length){const tr=document.createElement('tr');cell(tr,'No invitations yet.','dim').colSpan=4;I.append(tr)}
  for(const i of r.invites){const tr=document.createElement('tr');
    cell(tr,i.note||'–');cell(tr,when(i.created));
    cell(tr,i.used_at?`used by ${i.used_by||'a deleted account'}, ${when(i.used_at)}`:i.open?`open until ${when(i.expires)}`:'expired',i.open?'good':'dim');
    const a=cell(tr,'','act');if(i.open)a.append(btn('Revoke','warn',async()=>{await post('/api/admin/revoke',{id:i.id});load()}));
    I.append(tr)}
  const E=$('events');E.replaceChildren();
  for(const e of r.events){const tr=document.createElement('tr');cell(tr,when(e.at));cell(tr,e.kind,/fail|block|limit|refused/.test(e.kind)?'bad':'');cell(tr,e.user);cell(tr,e.ip,'dim');E.append(tr)}
}
$('inv').addEventListener('submit',async e=>{e.preventDefault();
  const r=await post('/api/admin/invite',{note:$('note').value,days:+$('days').value});
  if(r.path){showLink(r.path);say('New invitation, valid until '+when(r.expires)+'.',true);$('note').value='';load()}else say(r.error||'That did not work.')});
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('out').value);$('copy').textContent='Copied'}catch{$('out').select()}});
function tiles(r){const T=$('tiles');T.replaceChildren();
  const t=(n,l,extra)=>{const d=el('div','tile');d.append(el('b',null,n),el('span',null,l));if(extra)d.append(extra);T.append(d)};
  const act=r.users.filter(u=>!u.disabled).length,dis=r.users.length-act,u=r.usage;
  t(String(r.users.length),`accounts${dis?` · ${dis} disabled`:''}`);
  if(u){t(String(u.total.decks-u.standard.decks),'players\' decks');t(String(u.standard.decks),'standard decks');t(size(u.total.bytes),'decklists in total')}
  if(r.storage){t(size(r.storage.db),'database file (accounts and decks)');
    const k=r.storage.disk;if(k){const bar=el('div','bar'),i=el('i');i.style.width=Math.min(100,Math.round((1-k.free/k.total)*100))+'%';bar.append(i);t(size(k.free),`free of ${size(k.total)} on the disk`,bar)}}
  t(String(r.invites.filter(i=>i.open).length),'open invitations')}
function settings(r){const S=r.settings;$('set').hidden=!S;if(S){$('botDecks').value=S.botDecks;$('deckLimit').value=S.deckLimit;$('deckLimit').max=r.server?.deckLimits?.perUser||200}
  const D=$('srv');D.replaceChildren();const v=r.server||{},row=(k,x)=>D.append(el('dt',null,k),el('dd',null,x));
  row('Address',v.publicUrl||'not set (PUBLIC_URL)');row('Standard decks fetched again',v.decksRefreshHours?`every ${v.decksRefreshHours} hours`:'off');
  row('Login lasts',`${v.sessionDays} days (ends after ${v.sessionIdleDays} days without use); admin ${v.adminHours} hours`);row('Tables at once',String(v.maxRooms??'–'));
  row('Behind Caddy (TRUST_PROXY)',v.trustProxy?'yes':'no');if(v.deckLimits)row('Limits per deck',`${v.deckLimits.cards} cards, ${size(v.deckLimits.text)}`)}
async function loadDecks(){const r=await post('/api/admin/decks/all');DK=r.decks||[];
  const O=$('downer'),cur=O.value;for(const o of[...O.options].slice(2))o.remove();
  for(const n of[...new Set(DK.filter(d=>d.owner).map(d=>d.owner))])O.append(new Option(n,'u:'+n));O.value=[...O.options].some(o=>o.value===cur)?cur:'';showDecks()}
function showDecks(){const q=$('dq').value.trim().toLowerCase(),o=$('downer').value,T=$('decks');T.replaceChildren();
  const L=DK.filter(d=>(!o||(o==='std'?d.uid==null:'u:'+d.owner===o))&&(!q||[d.name,d.c,d.owner||'standard'].some(x=>(x||'').toLowerCase().includes(q))));
  $('dsum').textContent=`${L.length} of ${DK.length} decks · ${size(L.reduce((t,d)=>t+d.bytes,0))}`;
  if(!L.length){const tr=el('tr');cell(tr,DK.length?'No deck matches.':'No decks yet.','dim').colSpan=6;T.append(tr);return}
  for(const d of L.slice(0,500)){const tr=el('tr');
    const n=el('span');if(d.source){const a=el('a',null,d.name);a.href=d.source;a.rel='noopener noreferrer';a.target='_blank';n.append(a)}else n.append(el('span',null,d.name));
    if(d.c&&d.c!==d.name)n.append(el('span','dim',' · '+d.c));cell(tr,n);
    cell(tr,d.owner||'Standard deck',d.owner?'':'dim');cell(tr,String(d.cards),'num');cell(tr,size(d.bytes),'num');cell(tr,when(d.updated));
    const a=cell(tr,'','act');a.append(btn('View','sec',()=>view(d.id)),btn('Delete','warn',()=>del(d)));
    T.append(tr)}}
async function del(d){if(!confirm(`Delete ${d.name} (${d.owner||'standard deck'}) for good?`))return;
  const x=await post('/api/admin/decks/delete',{id:d.id});say(x.ok?'Deck deleted.':'That did not work.',x.ok);if(VW===d.id)closeView();loadDecks();load()}
// one deck with its list; the list is shown as text only
let VW=null;
async function view(id){const r=await post('/api/admin/decks/get',{id});if(!r.deck){say(r.error||'That did not work.');return}
  const d=r.deck;VW=d.id;$('vname').textContent=d.name;
  $('vmeta').textContent=[d.owner?'Owner: '+d.owner:'Standard deck',d.c&&'Commander: '+d.c,d.cards+' cards','updated '+when(d.updated),d.source].filter(Boolean).join(' · ');
  $('vlist').textContent=d.t;$('view').hidden=false;$('view').scrollIntoView({block:'start'});$('vclose').focus()}
function closeView(){VW=null;$('view').hidden=true;$('vlist').textContent=''}
$('vclose').addEventListener('click',closeView);
$('vdel').addEventListener('click',()=>{const d=DK.find(x=>x.id===VW);if(d)del(d)});
// feedback from players: text only, newest first
let FB=[];
async function loadFb(){const r=await post('/api/admin/feedback');FB=r.feedback||[];showFb()}
function showFb(){const w=$('fbshow').value,B=$('fb');B.replaceChildren();
  const L=FB.filter(f=>w==='all'||(w==='done')===f.done);
  if(!L.length){B.append(el('p','dim',FB.length?'Nothing here.':'No feedback yet.'));return}
  for(const f of L.slice(0,500)){const d=el('article','fbi'+(f.done?' done':''));
    const h=el('header');const who=el('span');who.append(span(f.kind==='idea'?'Idea':'Bug','tag'),span(' '+f.name+' · '+when(f.created)+(f.version?' · '+f.version:''),'dim'));
    const a=el('span','act');a.style.gap='6px';a.append(btn(f.done?'Open again':'Done','sec',async()=>{await post('/api/admin/feedback/done',{id:f.id,on:!f.done});loadFb();load()}),
      btn('Delete','warn',async()=>{if(!confirm('Delete this feedback for good?'))return;await post('/api/admin/feedback/delete',{id:f.id});loadFb();load()}));
    h.append(who,a);d.append(h,el('p',null,f.text));
    if(f.ctx){const x=el('details');x.append(el('summary',null,'Game log'),el('pre',null,f.ctx));d.append(x)}
    B.append(d)}}
$('fbshow').addEventListener('change',showFb);
// tabs: the address keeps the open tab (#decks), so a reload stays there
const TABS=[...document.querySelectorAll('[role=tab]')].map(b=>b.dataset.tab);
function tab(t){if(!TABS.includes(t))t='overview';
  for(const b of document.querySelectorAll('[role=tab]')){const on=b.dataset.tab===t;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1}
  for(const sec of document.querySelectorAll('section[data-in]'))sec.classList.toggle('off',sec.dataset.in!==t);
  if(location.hash!=='#'+t)history.replaceState(null,'','#'+t)}
for(const b of document.querySelectorAll('[role=tab]'))b.addEventListener('click',()=>{say('');tab(b.dataset.tab)});
tab(location.hash.slice(1));
$('dq').addEventListener('input',showDecks);$('downer').addEventListener('change',showDecks);
$('set').addEventListener('submit',async e=>{e.preventDefault();const r=await post('/api/admin/settings',{botDecks:$('botDecks').value,deckLimit:+$('deckLimit').value});
  if(r.ok){say('Settings saved.',true);load()}else say(r.error||'That did not work.')});
$('sdadd').addEventListener('submit',async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;say('Loading the deck …',true);
  const r=await post('/api/admin/decks/add',{url:$('sdurl').value});b.disabled=false;
  if(r.ok){say('Standard deck saved.',true);$('sdurl').value='';loadDecks();load()}else say(r.error||'That did not work.')});
$('sdref').addEventListener('click',async()=>{$('sdref').disabled=true;say('Fetching the standard decks from Archidekt …',true);
  const r=await post('/api/admin/decks/refresh');$('sdref').disabled=false;
  if(r.total!=null){say(`${r.total-r.failed} of ${r.total} reachable, ${r.changed} changed.`,!r.failed);loadDecks();load()}else say(r.error||'That did not work.')});
load();loadDecks();loadFb();
})();
