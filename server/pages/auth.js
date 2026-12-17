// Script of server/pages/auth.html, served as /auth.js: the pages allow no inline scripts (Content-Security-Policy).
(()=>{
const $=id=>document.getElementById(id);
const say=(t,ok)=>{const m=$('msg');m.textContent=t||'';m.className='msg '+(ok?'good':'bad')};
// where to go after login: only a path on this server, checked like safeNext() in server/auth.mjs (no control characters,
// no '//' or '\\'), then resolved and compared, so nothing the browser would read as another site gets through
const next=()=>{const n=new URLSearchParams(location.search).get('next')||'/';
  if(n.length>200||n.startsWith('//')||!/^\/(?:[A-Za-z0-9._~!$&'()*+,;=:@%/-]|\?)*$/.test(n))return'/';
  try{const u=new URL(n,location.origin);return u.origin===location.origin&&!u.pathname.startsWith('//')?u.pathname+u.search:'/'}catch{return'/'}};
async function post(path,body){
  try{const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),credentials:'same-origin',cache:'no-store'});
    let j={};try{j=await r.json()}catch{}return{ok:r.ok,status:r.status,...j}}
  catch{return{ok:false,error:'The server cannot be reached.'}}}
const busy=(f,on)=>{for(const b of f.querySelectorAll('button'))b.disabled=on};
const link=(href,text)=>{const a=document.createElement('a');a.href=href;a.textContent=text;$('links').append(a)};
const path=location.pathname;

if(path==='/login'){
  $('intro').textContent='Log in to play. Accounts are by invitation only.';$('login').hidden=false;$('lname').focus();
  $('login').addEventListener('submit',async e=>{e.preventDefault();const f=e.target;busy(f,true);say('');
    const r=await post('/api/login',{name:$('lname').value,password:$('lpw').value});busy(f,false);
    if(r.ok){location.replace(next());return}
    $('lpw').value='';say(r.error||'Login failed.');$('lpw').focus()});
}else if(path==='/welcome'){
  // the token stays after '#': it is never sent to a server in a URL, and it is removed from the address bar at once
  const tok=location.hash.slice(1);history.replaceState(null,'',location.pathname);
  let kind=null;
  (async()=>{
    if(!/^[\w-]{20,100}$/.test(tok)){$('title').textContent='Invitation';say('This link is incomplete. Copy the whole link from the message.');return}
    const r=await post('/api/invite',{token:tok});
    if(!r.ok){$('title').textContent='Invitation';say(r.error||'This link is not valid any more.');link('/login','Go to the login');return}
    kind=r.kind;
    if(kind==='reset'){$('title').textContent='New password';$('intro').textContent='Choose a new password for '+r.name+'. You are then logged out everywhere else.';$('snamel').hidden=true;$('sname').required=false;$('sbtn').textContent='Save password';$('spw').focus()}
    else{$('title').textContent=kind==='admin'?'Admin account':'Welcome!';$('intro').textContent=kind==='admin'?'This creates the one admin account of this server. Only you can invite people.':'You were invited to the Commander Playtester. Choose the name the others will see.';$('sname').focus()}
    $('signup').hidden=false})();
  $('signup').addEventListener('submit',async e=>{e.preventDefault();const f=e.target;
    if($('spw').value!==$('spw2').value){say('The two passwords are not the same.');$('spw2').focus();return}
    busy(f,true);say('');
    const r=await post('/api/register',{token:tok,name:kind==='reset'?'':$('sname').value,password:$('spw').value});busy(f,false);
    if(r.ok){say('Done.',true);location.replace(kind==='admin'?'/admin':'/');return}
    say(r.error||'That did not work.')});
}else if(path==='/account'){
  $('title').textContent='Your account';$('account').hidden=false;link('/','Back to the game');
  post('/api/me',{}).then(r=>{if(r.user){$('intro').textContent='Logged in as '+r.user.name+'.';if(r.user.admin)link('/admin','Admin page')}});
  $('account').addEventListener('submit',async e=>{e.preventDefault();const f=e.target;
    if($('apw').value!==$('apw2').value){say('The two new passwords are not the same.');$('apw2').focus();return}
    busy(f,true);say('');
    const r=await post('/api/password',{old:$('apw0').value,password:$('apw').value});busy(f,false);
    for(const i of['apw0','apw','apw2'])$(i).value='';
    say(r.ok?'The password is changed.':r.error||'That did not work.',r.ok)});
  $('logout').addEventListener('click',async()=>{await post('/api/logout',{});location.replace('/login')});
}
})();
