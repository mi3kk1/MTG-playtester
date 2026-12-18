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

async function load(){
  const r=await post('/api/admin/state');if(!r.ok){if(r.error)say(r.error);return}
  if(!$('days').options.length)for(let d=1;d<=r.inviteDays.max;d++)if([1,2,3,7,14].includes(d))$('days').append(new Option(d+(d===1?' day':' days'),d,d===r.inviteDays.def,d===r.inviteDays.def));
  const U=$('users');U.replaceChildren();
  for(const u of r.users){const tr=document.createElement('tr');
    const n=document.createElement('span');n.append(span(u.name));if(u.admin)n.append(span('admin','tag'));cell(tr,n);
    cell(tr,u.disabled?'disabled':u.locked?'locked (wrong passwords)':'active',u.disabled||u.locked?'bad':'');
    cell(tr,when(u.last_login));cell(tr,String(u.sessions));
    const a=cell(tr,'','act');
    if(!u.admin){
      a.append(btn(u.disabled?'Enable':'Disable','sec',async()=>{if(!u.disabled&&!confirm(`Disable ${u.name}? They are logged out at once.`))return;await post('/api/admin/disable',{id:u.id,on:!u.disabled});load()}));
      a.append(btn('New password link','sec',async()=>{const x=await post('/api/admin/reset',{id:u.id});if(x.path){showLink(x.path);say(`Link for ${u.name} to set a new password, valid 24 hours.`,true)}}));
      if(u.sessions)a.append(btn('Log out','sec',async()=>{await post('/api/admin/logout',{id:u.id});load()}));
      a.append(btn('Delete','warn',async()=>{if(!confirm(`Delete the account ${u.name} for good?`))return;await post('/api/admin/delete',{id:u.id});load()}));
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
// standard decks
async function loadDecks(){
  const r=await post('/api/admin/decks');const T=$('sdecks');T.replaceChildren();
  if(!r.decks?.length){const tr=document.createElement('tr');cell(tr,'No standard decks.','dim').colSpan=5;T.append(tr);return}
  for(const d of r.decks){const tr=document.createElement('tr');
    const a=document.createElement('a');a.href='https://archidekt.com/decks/'+d.archidekt;a.textContent=d.name;a.rel='noopener noreferrer';a.target='_blank';cell(tr,a);
    cell(tr,d.group?'Player '+d.group:'–');cell(tr,String(d.cards));cell(tr,when(d.updated));
    cell(tr,'','act').append(btn('Remove','warn',async()=>{if(!confirm(`Remove ${d.name} from the standard decks?`))return;await post('/api/admin/decks/remove',{id:d.id});loadDecks()}));
    T.append(tr)}}
$('sdadd').addEventListener('submit',async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;say('Loading the deck …',true);
  const r=await post('/api/admin/decks/add',{url:$('sdurl').value,group:+$('sdgrp').value});b.disabled=false;
  if(r.ok){say('Standard deck saved.',true);$('sdurl').value='';loadDecks()}else say(r.error||'That did not work.')});
$('sdref').addEventListener('click',async()=>{$('sdref').disabled=true;say('Fetching the standard decks from Archidekt …',true);
  const r=await post('/api/admin/decks/refresh');$('sdref').disabled=false;
  if(r.total!=null){say(`${r.total-r.failed} of ${r.total} reachable, ${r.changed} changed.`,!r.failed);loadDecks()}else say(r.error||'That did not work.')});
load();loadDecks();
})();
