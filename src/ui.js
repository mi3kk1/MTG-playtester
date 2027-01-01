// ---------- Interface ----------
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const LS={get(k,d){try{const v=localStorage.getItem('ctt.'+k);return v?JSON.parse(v):d}catch{return d}},set(k,v){try{localStorage.setItem('ctt.'+k,JSON.stringify(v))}catch{}},del(k){try{localStorage.removeItem('ctt.'+k)}catch{}}};
const IMG=LS.get('img3',{});let imgState='';
for(const k in IMG)if(/^https:\/\/api\./.test(IMG[k]?.u))delete IMG[k]; // old links that asked the API for every picture
// Image sources in a fixed order. If one fails, the next takes over. Every start begins with Scryfall again.
const UID=new Map(),QN={sf:'Scryfall',ar:'Archidekt',ed:'EDHREC',ga:'Gatherer'},QS=['sf','ar','ed','ga'],qst={},badI=new Set();
const front=c=>c.front||c,SFI='cards.scryfall.io';
// Scryfall's picture links of a card: `grid` is WebP, `jpeg` the same size as JPEG. `normal` is its name until 2027-01-01.
const sfPic=o=>{const u=o?.grid||o?.jpeg||o?.normal;return/^https:\/\//.test(u||'')?u:''};
function imgUrl(q,k){if(q==='sf')return IMG[k]?.u;if(q==='ga')return/^T\d+$/.test(k)||!find(k)?undefined:'https://gatherer.wizards.com/Handlers/Image.ashx?type=card&name='+encodeURIComponent(k);return idUrl(`card-images.${q==='ar'?'archidekt':'edhrec'}.com`,k)}
// direct link by card id (src/ids.bin: normal printings only), without asking the API; all three hosts use the same path
const sfUrl=id=>`https://${SFI}/grid/front/${id[0]}/${id[1]}/${id}.webp`;
function idUrl(host,k){if(/^T\d+$/.test(k)){const id=host===SFI&&UID.get(k);return id?sfUrl(id):undefined}
  const c=find(k);if(!c)return;
  const f=front(c),id=UID.get(f.n);if(!id)return;const bk=norm(k)!==norm(f.n)&&/^(Dou|Mod|Mel)/.test(f.mode||f.back?.mode||'');return`https://${host}/grid/${bk?'back':'front'}/${id[0]}/${id[1]}/${id}.webp`}
// cards and tokens whose direct link failed ask the API instead
const badId=new Set(),direct=k=>badId.has(k)?undefined:idUrl(SFI,k);
// best source for a card; fallbacks only once Scryfall has really failed
const imgOf=k=>{for(const q of QS){if(qst[q]==='aus'||badI.has(q+k)||(q!=='sf'&&qst.sf!=='aus'))continue;const u=imgUrl(q,k);if(u)return{u,q}}return null};
const nCnt={};
function imgOk(e){const q=e.dataset.q;nCnt[q]=(nCnt[q]||0)+1;if(q!=='sf'&&qst[q]!=='ok'){qst[q]='ok';upQ()}}
function imgErr(e){const{q,k}=e.dataset,d=q==='sf'&&direct(k);if(d&&e.src!==d){IMG[k]={u:d};e.src=d;return} // a saved link no longer works
  if(d){badId.add(k);delete IMG[k];want([k])}else badI.add(q+k);nCnt['-'+q]=(nCnt['-'+q]||0)+1;if(!nCnt[q]&&nCnt['-'+q]>=3&&qst[q]!=='aus'){qst[q]='aus';upQ();redraw()}
  const n=imgOf(k);if(n){e.dataset.q=n.q;e.src=n.u}else{e.parentNode.classList.remove('im');e.remove()}}
function upQ(){const a=QS.find(q=>q!=='sf'&&qst[q]==='ok');imgState=qst.sf==='aus'?(a?'alt':QS.every(q=>qst[q]==='aus')?'off':imgState||'alt'):imgState;const e=$('#qs');if(e)e.textContent=qText()}
const qText=()=>qst.sf!=='aus'?'':imgState==='off'?'No image source can be reached.':`Scryfall can’t be reached here. Card images come from ${QN[QS.find(q=>q!=='sf'&&qst[q]!=='aus')]||'nowhere'} instead.`;
const S=Object.assign({seats:['krenko','talrand','meren','lathril'],tmom:5,lists:{},lvl:'1',stop:'smart',start:'rnd',tempo:'f',mull:'cmd',theme:'auto',names:['','','','']},LS.get('setup',{}));
const nam=(j,k)=>(S.names?.[j]||'').trim()||(j?dname(k).split(',')[0]:'');
if(!(S.v>=3)){S.v=3;S.seats=['krenko','talrand','meren','lathril'].map((d,j)=>S.lists[S.seats[j]]?S.seats[j]:d);LS.del('game');LS.del('img')}
if(!(S.v>=3.1)){S.v=3.1;S.tempo='f'}
if(!(S.v>=4)){S.v=4;delete S.ark;delete S.grp}// version 19: player decks are no longer built in or loaded from GitHub
if(!(S.v>=4.1)){S.v=4.1;if(S.tempo==='k')S.tempo='f'}// version 24.17: "On click" was the old default, it moves to "Flowing" once
let U={view:'setup',sel:null,mode:null,def:1,from:0,picks:[],dlg:null,fast:false},undo=[],timer=null,DK={};
const kcol=c=>{const s=c.col||(c.land?(c.mana?.c.length===1&&c.mana.c!=='C'?c.mana.c:''):'');return s.length>1?'M':s||'C'};
const pips=c=>symbols(c.split('#')[0]).map(s=>`<i class="pip p${s.length===1?s:''}" style="font-style:normal">${esc(s.length===2&&!/\d/.test(s)?s[0]+'/'+s[1]:s)}</i>`).join('');
const typ=t=>t;
const KN={F:'flying',R:'reach',T:'trample',H:'haste',V:'vigilance',D:'deathtouch',L:'lifelink',1:'first strike',2:'double strike',I:'indestructible',X:'hexproof',M:'menace',w:'islandwalk',K:'forestwalk',A:'attacks each combat if able',h:'flanking',O:'can’t be blocked by more than one creature',E:'can block only creatures with flying',e:'doesn’t untap during your untap step',Q:'mountainwalk',P:'plainswalk',S:'can only be blocked by sea monsters',W:'ward',f:'flash',d:'defender',U:'can’t be countered',t:'enters tapped',z:'free if your commander is on the battlefield',Z:'alternative cost available',u:'undying',p:'persist',s:'swampwalk',i:'intimidate',8:'fear',9:'shroud',j:'can’t block',0:'unblockable',v:'delve',n:'infect',q:'can’t be blocked by tokens',y:'can only be blocked by Spirits',x:'can’t be blocked by toughness 3 or greater',g:'can’t be blocked by the monarch',o:'wither','&':'myriad','%':'improvise','$':'convoke',Y:'all creatures able to block it do so',k:'must be blocked if able',J:'can’t attack alone',N:'can’t block alone',3:'can’t be blocked except by three or more creatures',5:'shadow',6:'horsemanship',7:'can’t attack',l:'blocks each combat if able',a:'can attack as though it didn’t have defender'};
/*CARDTEXT*/
/*SETUP*/
/*BOARD*/
/*ACTIONS*/
/*FLOW*/
/*COMMANDS*/
/*ONLINE*/
/*OPERATOR*/
/*DECKSYNC*/
/*LEARN*/
/*TABLE*/
/*PHONE*/
/*PLUS*/
/*MENU*/
/*SYNTH*/
/*SOUND*/
let soon2;
app.addEventListener('input',e=>{const t=e.target;if(t.dataset.c==='flt'){if(U.mode?.k==='pk')U.mode.flt2=t.value;else U.dlg.f=t.value;render()}if(t.dataset.c==='impt'){U.imp.t=t.value;clearTimeout(soon2);soon2=setTimeout(()=>U.imp&&impUpd(),200)}if(t.dataset.c==='clt'){U.chk.txt=t.value;clearTimeout(soon2);soon2=setTimeout(()=>{if(U.chk)$('#clr').innerHTML=clRes()},250)}if(t.dataset.c==='impn')U.imp.n=t.value});
if(window.CARDS)(async()=>{
  try{
    const b=Uint8Array.from(atob(window.CARDS),c=>c.charCodeAt(0));
    loadDB(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text());window.CARDS=null;{const B=atob(window.IDS),hx=n=>{let s='';for(let j=0;j<16;j++)s+=B.charCodeAt(n+j).toString(16).padStart(2,'0');return s.replace(/^(.{8})(.{4})(.{4})(.{4})(.+)$/,'$1-$2-$3-$4-$5')};UID.get=n=>{const i=NIX.get(n);if(i==null||i*16>=B.length)return;const s=hx(i*16);return/^0{8}-/.test(s)?undefined:s};const NIX=new Map(NAMES.map((n,i)=>[n,i]));TOK.forEach((t,i)=>NIX.set('T'+i,NAMES.length+i))}
    for(const k in IMG)if(idUrl(SFI,k))delete IMG[k]; // links saved earlier may show a special printing
    for(const e of LV)try{teach(e)}catch(x){console.warn('Skipped learned card',x)}
    for(const k of S.seats)if(k&&!PRE[k]&&!S.lists[k])S.seats[S.seats.indexOf(k)]='';if(!S.seats[0])S.seats[0]='krenko';
    render();
  }catch(e){app.innerHTML='<p style="padding:24px">The card data could not be loaded. Please reload the page or use a current browser.</p>';console.error(e)}
})();
