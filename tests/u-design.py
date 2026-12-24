# Card details, the box that shows a cast, opponents' picture tiles, the stops table and the table drafts, at every supported size.
# Usage: cd src && python3 ../tests/u-design.py   (after a build); single window sizes: ... u-design.py 1920x945 390x844
import os,sys
from playwright.sync_api import sync_playwright
ok=bad=0;ONLY=sys.argv[1:]
def A(n,c,x=''):
  global ok,bad
  if c:ok+=1
  else:bad+=1;print('FAIL',n,x)
SET="""()=>{TT.neu();return TT.E(`(()=>{S.tview='panels';S.tstop7={};S.tempo='0';const o=k=>TT.put(k,'bf',1),me=(k,x)=>TT.put(k,'bf',0,x);
 const s=me('Solemn Simulacrum',{p1:2,dmg:1,mp:1,mq:1});G.at=1;me('Lightning Greaves',{at:s});me('Glorious Anthem');me('Sol Ring',{tap:1});
 for(const k of ['Shivan Dragon','Goblin King','Serra Angel','Mind Stone','Forest'])o(k);
 for(const t of ['You cast Solemn Simulacrum.','Solemn Simulacrum attacks Opp.','Solemn Simulacrum deals 3 combat damage to Opp.'])log(HU,t,'');render();return s})()`)}"""
# long cards for the fit check: the ones with the most text the game knows
LONG="""()=>TT.E(`(()=>{const L=[];for(const n of Object.keys(PRE).flatMap(k=>{const d=parseDeck(preList(k));return[...d.cmd,...(d.main||d.cards||d.L||[]).map(x=>x.n||x[0]||x)]}))if(typeof n==='string'&&find(n)&&!L.includes(n))L.push(n);
 for(const n of ['Urza, Lord High Artificer','Atraxa, Grand Unifier','Kenrith, the Returned King','Golos, Tireless Pilgrim','Cryptic Command','Jace, the Mind Sculptor','Skullclamp','Umezawa’s Jitte'])if(find(n)&&!L.includes(n))L.push(n);
 return L.map(n=>[n,descr(find(n)).join('').length]).sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>x[0])})()`)"""
# the engine's choices (rulePick): every option is a button, in the engine's order, and all of them are visible
def picks(pg,T):
  for name,o in(('colours',['White','Blue','Black','Red','Green']),('eight targets',[f'Archangel of Thune #{i} (Opp)' for i in range(8)]),('31 amounts',[str(i+1) for i in range(31)])):
    pg.evaluate("o=>{const G=TT.G;G.ruleReplay={answers:[],random:[],sig:'s'};G.ruleSeq=(G.ruleSeq||0)+1;G.prompts=[{t:'rulePick',seq:G.ruleSeq,h:0,title:'Craw Wurm: choose',options:o,fallback:0}];TT.E('render()')}",o);pg.wait_for_timeout(60)
    r=pg.evaluate("()=>{const d=document.querySelector('.det'),D=d.getBoundingClientRect(),B=[...d.querySelectorAll('[data-a=rulePick]')];return[B.map(e=>e.querySelector('span').textContent),B.every((e,j)=>{const q=e.getBoundingClientRect();return+e.dataset.pick===j&&q.top>=D.top&&q.bottom<=D.bottom+1&&q.right<=D.right+1&&q.bottom<=innerHeight})]}")
    A(T+'choice: '+name,r==[o,True],r)
  pg.evaluate("()=>{delete TT.G.ruleReplay;TT.G.prompts=[];TT.E('render()')}")
with sync_playwright() as p:
  b=p.chromium.launch()
  for w,h in((1440,900),(1920,1080),(2560,1440),(3440,1440),(390,844)):
    if ONLY and f'{w}x{h}' not in ONLY:continue
    mob=w<900;c=b.new_context(viewport={'width':w,'height':h},has_touch=mob,is_mobile=mob);pg=c.new_page();er=[]
    pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort());pg.on('pageerror',lambda e:er.append(str(e)[:300]))
    pg.on('console',lambda m:er.append(m.text[:300]) if m.type=='error' and 'ERR_' not in m.text else None)
    pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=30000);T=f'{w}: '
    A(T+'the design is chosen before the game',pg.locator('.tvp label b').all_inner_texts()==(['Automatic','Duel','All boards','Legacy design'] if mob else ['Legacy design','Opponents on the left','Open table']))
    r=pg.evaluate("()=>[document.documentElement.scrollWidth<=innerWidth+1,document.documentElement.scrollHeight<=innerHeight+1&&[...document.querySelectorAll('.lobg,.lobp')].every(e=>e.scrollHeight<=e.clientHeight+6&&e.getBoundingClientRect().bottom<=innerHeight+1),document.querySelectorAll('.lobg .seat').length]")
    A(T+'the solo lobby fits the window',r[0] and (mob or r[1]) and r[2]==4,r)
    pg.evaluate("()=>document.querySelector('#lvl-2').click()");A(T+'a lobby option is kept',pg.evaluate("TT.E('S.lvl')")=='2');pg.evaluate("()=>document.querySelector('#lvl-1').click()")
    pg.click('.lobx >> nth=2');A(T+'a seat can be left empty',pg.evaluate("TT.E('S.seats[3]')")=='' and pg.locator('.seat.none').count()==1);pg.select_option('#seat3','lathril')
    if not mob:pg.evaluate("()=>document.querySelector('.tvp [value=rail]').click()");A(T+'the choice is kept',pg.evaluate("TT.E('S.tview')")=='rail')
    pg.evaluate("()=>TT.E('busy=true')") # no picture downloads: their redraw could replace a card in the middle of a click
    if w==1440: # every sentence of every known card appears in exactly one group
      r=pg.evaluate("()=>TT.E(`(()=>{const B=[],S=new Set(),n=L=>L.join('|').toLowerCase().replace(/[^a-z0-9]/g,'').length;let k=0;for(const p of Object.keys(PRE))for(const x of [parseDeck(preList(p))])for(const e of [...x.cmd,...(x.main||x.cards||x.L||[]).map(y=>y.n||y[0]||y)]){const c=typeof e==='string'&&find(e);if(!c||S.has(e))continue;S.add(e);k++;const a=descr(c),g=doesOf(c).flatMap(y=>y[1]);if(a.some(s=>!g.join(' ').includes(s.split(': ')[0].slice(0,18))))B.push([e,a,g])}return[k,B.slice(0,3)]})()`)")
      A('every effect is in a group',r[0]>50 and not r[1],r)
    s=pg.evaluate(SET)
    def sheet(i):
      if mob:pg.evaluate("i=>{document.querySelector('.full')?.remove();TT.E(`(()=>{const b=document.createElement('div');b.className='full';b.innerHTML=cinfo(cOf(${i}));document.body.append(b)})()`.replace('${i}',i))}",i);pg.wait_for_timeout(30);return '.full'
      pg.evaluate("i=>{TT.U.tpin=i;TT.E('render()')}",i);return '#tpin'
    q=sheet(s);t=pg.inner_text(q)
    for x in('printed 2/2','counters +2/+2','until end of turn +1/+1','haste','1 marked','Lightning Greaves','Draw 1 card','attacks Opp'):A(T+'details say '+x,x in t,t)
    FIT="q=>{const e=document.querySelector(q),r=e.getBoundingClientRect();return e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&parseFloat(getComputedStyle(e.querySelector('.cx')).fontSize)}"
    A(T+'details without scrolling',pg.evaluate(FIT,q))
    for n in pg.evaluate(LONG):
      i=pg.evaluate("n=>{const i=TT.put(n,'bf',0,{p1:1});TT.G.players[0].bf.at(-1).tap=1;return i}",n);f=pg.evaluate(FIT,sheet(i));A(T+'fits: '+n,f and f>=9.5,f);pg.evaluate("i=>{const L=TT.G.players[0].bf;L.splice(L.findIndex(x=>x.id===i),1)}",i)
    pg.evaluate("()=>{document.querySelector('.full')?.remove();TT.U.tpin=null;TT.E('render()')}")
    if not mob: # pointing at a card
      pg.locator('.fld .c[data-id="%d"]'%s).hover();pg.wait_for_timeout(60);A(T+'hover without scrolling',pg.evaluate(FIT,'#hov'));pg.mouse.move(2,2)
    # someone casts: the card keeps the shape of a card
    pg.evaluate("()=>TT.E(`fxToast({id:1,p:1,c:{id:99999,k:'Craw Wurm',o:1,c:1},x:0,pay:{}})`)");r=pg.evaluate("()=>{const e=document.querySelector('.fxt>.c');return e.offsetHeight/e.offsetWidth}");A(T+'cast box keeps the card shape',abs(r-1.3934)<.03,r)
    # the card on the stack: what it does now and its text stand next to the picture, all of it visible
    for n in('Shock','Solemn Simulacrum','Cryptic Command','Atraxa, Grand Unifier'):
      pg.evaluate("n=>TT.E(`(()=>{G.stack=[{id:7001,p:1,c:{id:99998,k:'`+n+`',o:1,c:1},x:0,pay:{}}];G.priority={id:7001,seat:HU,passed:[],seq:1,wait:'stack'};U.wait='stack';render()})()`)",n)
      r=pg.evaluate("()=>{const x=document.querySelector('.sone'),d=x?.closest('.det'),a=x?.querySelector('.c').getBoundingClientRect(),b=x?.querySelector('.cxs').getBoundingClientRect();return x&&[b.left>=a.right,mb(d),x.innerText];function mb(d){return innerWidth<900||d.scrollHeight<=d.clientHeight+1&&d.scrollWidth<=d.clientWidth+1}}")
      A(T+'stack card: text next to the picture: '+n,r and r[0] and r[1],r)
      if n=='Solemn Simulacrum' and not mob:A(T+'stack card shows the card text','Draw 1 card' in r[2],r)
    pg.evaluate("()=>TT.E('G.stack=[];G.priority=null;U.wait=null;render()')")
    # opponents: picture tiles with name and power; yours: whole cards
    pg.evaluate("()=>TT.E('render()')")
    A(T+'yours are whole cards, on a phone tiles',pg.locator('.fld .slot .c').count()>0 and pg.locator('.fld .c.kt').count()==(pg.locator('.fld .slot .c').count() if mob else 0))
    A(T+'opponents are picture tiles',pg.locator('.foe .c.kt').count()>=4 and pg.locator('.foe .slot .c:not(.kt)').count()==0)
    r=pg.evaluate("()=>[...document.querySelectorAll('.foe .c.kt')].map(e=>[e.querySelector('.ktx b').textContent,e.querySelector('.ktn')?.textContent])");A(T+'tile shows name and power',['Shivan Dragon','5/5'] in r and ['Mind Stone',None] in r,r)
    picks(pg,T)
    # stops: every player and phase at once
    if mob:pg.locator('[data-a=tstops]').click()
    st=lambda:pg.evaluate("()=>TT.E('JSON.stringify([S.tstop7,G.stops&&G.stops[HU]])')")
    A(T+'stops: a row for every player',pg.locator('.tsg .tsr0:not(.hd0)').count()==pg.evaluate('TT.G.players.length'))
    pg.locator('[data-a=tstg][data-r="1"][data-k="6"]').click();A(T+'a click sets the stop in the game',pg.evaluate("()=>TT.E('G.stops[HU][G.players.find(p=>p.i!==HU).i]')")==64,st())
    A(T+'the set stop is marked',pg.locator('.tsc.on').count()==1);pg.wait_for_timeout(500)
    pg.locator('[data-a=tstg][data-r="1"][data-k="6"]').click();A(T+'a second click removes it',pg.locator('.tsc.on').count()==0,st())
    A(T+'no stop where the game waits anyway',pg.locator('[data-a=tstg][data-r="0"][data-k="3"]').is_disabled())
    pg.locator('[data-a=tstc][data-k="4"]').click();A(T+'a phase name sets it for all opponents',pg.locator('.tsc.on').count()==pg.evaluate('TT.G.players.length')-1)
    A(T+'the stops table is not cut off',pg.evaluate("()=>{const e=document.querySelector('.tsg'),r=e.getBoundingClientRect();return r.right<=innerWidth&&r.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth+1}"))
    if mob:pg.locator('.pss [data-a=tstops].pcl').click()
    if not mob:
      A(T+'the look is chosen in the menu, not on the table',pg.locator('.game>header select').count()==0);pg.locator('#menu').click();pg.locator('#tview').select_option('open')
      A(T+'the menu changes the look',pg.evaluate("document.documentElement.dataset.view")=='open');pg.evaluate("()=>TT.E('U.more=0;render()')")
    # the three views of the table show the same permanents, nothing overlaps, and cards can be clicked
    ids=lambda:pg.evaluate("()=>[...document.querySelectorAll('.fld .slot .c,.foe .slot .c')].map(e=>+e.dataset.id).sort().join()")
    r0=ids()
    for k in('panels',) if mob else('panels','rail','open'):
      pg.evaluate("k=>TT.E('U.tpin=null;U.sel=null;S.tview=`'+k+'`;render()')",k);D=T+f'{k}: ';A(D+'same permanents',ids()==r0 and r0)
      A(D+'nothing wider than the window',pg.evaluate('document.documentElement.scrollWidth')<=w)
      if not mob:
        r=pg.evaluate("()=>{const R=[...document.querySelectorAll('.foe,.fld,.hand,.band>.act,.piles,.cz,.st,.tm,.ttk,.game>header')].map(e=>[e.className||e.tagName,e.getBoundingClientRect()]).filter(x=>x[1].width),B=[];R.forEach(([n,a],i)=>{if(a.right>innerWidth+1||a.bottom>innerHeight+1||a.left<-1)B.push([n,'outside']);R.slice(i+1).forEach(([m,b])=>{if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)B.push([n,m])})});return B}");A(D+'areas do not overlap',not r,r)
        A(D+'details without scrolling',pg.evaluate(FIT,sheet(s)));pg.evaluate("()=>{TT.U.tpin=null;TT.E('render()')}")
      if not mob:pg.mouse.move(w//2,3) # away from the opponents, pointing at them opens their whole board
      pg.wait_for_timeout(600) # two quick clicks on one card are the shortcut that plays or taps it
      pg.locator('.fld .c[data-id="%d"]'%s).click(position={'x':12,'y':8});A(D+'click selects',pg.evaluate('TT.U.sel')==s)
    # an opponent's effect makes you give something up: marked as hostile, with who and which card; your own effects and rules are not
    HX="()=>[document.querySelector('.hrmb')?.innerText.replace(/\\s+/g,' '),!!document.querySelector('.game.hrm'),document.querySelectorAll('.game.hrm .c.ok').length,document.querySelectorAll('.hsrc').length]"
    pg.evaluate(SET);pg.evaluate("()=>{TT.put('Fleshbag Marauder','bf',1);TT.E('U.picks=[];edict(ME(),`c`,1,`Fleshbag Marauder`);render()')}");r=pg.evaluate(HX)
    A(T+'hostile effect: who, what and which card',r[1] and r[2]>0 and 'Opp' in r[0] and 'Fleshbag Marauder makes you sacrifice' in r[0] and(mob or r[3]==1),r)
    A(T+'hostile effect: the whole request is visible',pg.evaluate("()=>{const d=document.querySelector('.det'),a=d.getBoundingClientRect(),h=d.querySelector('h2').getBoundingClientRect();return h.bottom<=a.bottom+1&&h.top>=a.top}"))
    pg.evaluate("()=>{TT.put('Merciless Executioner','bf',0);TT.E('G.prompts=[];edict(ME(),`c`,1,`Merciless Executioner`);render()')}");A(T+'your own effect is not hostile',not pg.evaluate(HX)[1])
    pg.evaluate("()=>TT.E('G.prompts=[{t:`disc`,h:HU,n:1,cleanup:true,s:`Hand size limit`}];render()')");A(T+'the hand size limit is not hostile',not pg.evaluate(HX)[1]);pg.evaluate("()=>TT.E('G.prompts=[];render()')")
    A(T+'no script errors',not er,er[:3]);c.close()
  # nothing on the table ever scrolls and every button is complete, in windows as a browser really leaves them (tabs, taskbar)
  SCR="""()=>[...document.querySelectorAll('.game *')].filter(e=>e.clientHeight&&e.clientWidth&&e.checkVisibility()).filter(e=>{const s=getComputedStyle(e);return /(auto|scroll)/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+1||/(auto|scroll)/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+1}).map(e=>(e.id||e.className)+' '+e.scrollHeight+'/'+e.clientHeight).concat((()=>{const f=document.querySelector('.fld').getBoundingClientRect(),q=[...document.querySelectorAll('.fld .slot')].filter(e=>{const r=e.getBoundingClientRect();return r.bottom>f.bottom+3||r.right>f.right+3});return q.length?['cut off in your field: '+q.length]:[]})()).concat([...document.querySelectorAll('.band>.act button')].filter(b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2;return !b.contains(document.elementFromPoint(x,r.top+3))||!b.contains(document.elementFromPoint(x,r.bottom-3))}).map(b=>'cut off: '+b.dataset.a+(b.dataset.k||'')))"""
  FILL="""n=>TT.E(`(()=>{TT.neu();S.tstop7={1:[2]};const K=['Serra Angel','Shivan Dragon','Goblin King','Mind Stone','Sol Ring','Glorious Anthem','Grizzly Bears','Forest','Island','Plains','Swamp','Mountain','Baneslayer Angel','Lightning Greaves','Oblivion Ring'];for(let j=0;j<${n};j++)for(const o of[0,1])TT.put(K[j%K.length],'bf',o,{p1:j%4});for(let j=0;j<8;j++)TT.put('Shock','hand',0);})()`.replace('${n}',n))"""
  for w,h in((1920,945),(1920,860),(2560,1300),(3440,1300),(1440,760),(1366,650),(1100,640)):
    if ONLY and f'{w}x{h}' not in ONLY:continue
    pg=b.new_page(viewport={'width':w,'height':h});pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort());pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=30000);pg.evaluate("()=>TT.E('busy=true')")
    BOX="q=>{const e=document.querySelector(q);if(!e||!e.offsetWidth||getComputedStyle(e).visibility==='hidden')return null;const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom,e.scrollHeight-e.clientHeight]}"
    for v in('panels','rail','open'):
      # every opponent's spell shows the box in the middle and the small one in that player's panel, also when you can respond
      for ans in(0,1):
        pg.evaluate(FILL,10);pg.evaluate("v=>{document.querySelector('.fxt')?.remove();TT.E('S.tview=`'+v+'`');TT.go();TT.E('render()')}",v)
        pg.evaluate("a=>TT.E('G.stack=[{id:G.nid++,p:1,c:{id:G.nid++,k:`Craw Wurm`,o:1,c:1},x:0,pay:{}}];'+(a?'G.priority={id:G.stack[0].id,seat:HU,passed:[],seq:1,wait:`stack`};U.wait=`stack`;':'')+'render()')",ans)
        r=pg.evaluate("()=>[document.querySelectorAll('.fxt').length,document.querySelector('.fxt')?.innerText,document.querySelector('.foe[data-pl=\"1\"] .tcst.live b')?.textContent,document.querySelectorAll('.tcst').length,document.querySelector('.fxt')?.style.getPropertyValue('--sc'),document.querySelector('.foe[data-pl=\"1\"]').style.getPropertyValue('--sc')]")
        A(f'{w}x{h} {v}: the cast box has the colour of the player',r[4] and r[4]==r[5],r)
        A(f'{w}x{h} {v}: box for a cast, can respond {ans}',r[0]==1 and 'Craw Wurm' in(r[1]or'')and r[2]=='Craw Wurm' and r[3]==1,r)
        pg.evaluate("()=>document.querySelector('.fxt').remove()");pg.evaluate("()=>TT.E('render()')");A(f'{w}x{h} {v}: shown only once',pg.locator('.fxt').count()==0)
        pg.evaluate("()=>TT.E('G.stack=[];G.priority=null;U.wait=null;render()')");A(f'{w}x{h} {v}: the small box stays a moment',pg.locator('.tcst:not(.live)').count()==1)
      # drawing the table again moves nothing: a card an opponent just cast flies in once, everything else stays, also with details pinned
      pg.evaluate("()=>{if(window.AN)return;window.AN=[];const a=Element.prototype.animate;Element.prototype.animate=function(k,o){AN.push((this.querySelector('.c')||this).title+' '+(this.closest('.foe,.fld,.hand,.cz')?.className||'')+' '+(k[0].translate||'new'));return a.call(this,k,o)}}")
      pg.evaluate("()=>TT.E('G.stack=[{id:G.nid++,p:1,c:{id:G.nid++,k:`Craw Wurm`,o:1,c:1},x:0,pay:{}}];render();G.players[1].bf.push(G.stack.pop().c);U.tpin=G.players[1].bf[0].id;render()')");pg.wait_for_timeout(450)
      pg.evaluate("()=>Promise.all(document.getAnimations().filter(a=>a.constructor===Animation).map(a=>a.finished.catch(()=>{})))");A(f'{w}x{h} {v}: the last cast still shows',pg.locator('.tcst').count()==1);pg.evaluate("()=>{AN.length=0;TT.E('render()')}");pg.wait_for_timeout(300);pg.evaluate("()=>TT.E('render()')");r=pg.evaluate('AN');A(f'{w}x{h} {v}: drawing again moves no card',not r,r[:6]);pg.evaluate("()=>{TT.U.tpin=null;document.querySelector('.fxt')?.remove();TT.E('render()')}")
      # the board in the large area: an opponent's as whole cards, yours as tiles in that panel; back by itself while you pick attackers
      pg.evaluate(FILL,60);pg.evaluate("()=>{TT.go();TT.E('render()')}");pg.locator('.foe[data-pl="1"] [data-a=tswap]').click();q=pg.locator('.foe[data-pl="0"] .hd').bounding_box();pg.mouse.move(q['x']+8,q['y']+8);pg.wait_for_timeout(450);A(f'{w}x{h} {v}: nothing covers the board you switched to',not pg.evaluate(BOX,'#tzm'));pg.mouse.move(w//2,3);pg.wait_for_timeout(450)
      SW="()=>[TT.E('TABLE.shown()'),[...document.querySelectorAll('.foe')].map(e=>+e.dataset.pl),document.querySelectorAll('.fld .c.kt').length,document.querySelectorAll('.foe .slot .c:not(.kt)').length,document.querySelectorAll('.fld .slot').length>5,document.querySelector('.tbigh')?.innerText]"
      r=pg.evaluate(SW);A(f'{w}x{h} {v}: the opponent’s board is large',r[0]==1 and 0 in r[1] and 1 not in r[1] and r[2]==r[3]==0 and r[4] and 'Opp' in(r[5]or''),r);r=pg.evaluate(SCR);A(f'{w}x{h} {v}: swapped, nothing scrolls',not r,r)
      pg.evaluate("()=>TT.E('U.mode={k:`atk`,atk:{}};render()')");r=pg.evaluate(SW);A(f'{w}x{h} {v}: your board is large while you attack',r[0]==0 and 0 not in r[1],r)
      pg.evaluate("()=>TT.E('U.mode=null;render()')");A(f'{w}x{h} {v}: and the other one returns',pg.evaluate(SW)[0]==1)
      pg.locator('.tbigh [data-a=tswap]').click();A(f'{w}x{h} {v}: back to your board',pg.evaluate(SW)[0]==0 and pg.locator('.tbigh').count()==0)
      # an opponent's whole board and the details of a card never cover each other
      pg.evaluate(FILL,60);pg.evaluate("()=>{TT.go();TT.E('render()')}");pg.mouse.move(2,2);pg.wait_for_timeout(450);f=pg.locator('.foe').first;q=f.locator('.hd').bounding_box();hd=(q['x']+8,q['y']+8)
      pg.mouse.move(*hd);pg.wait_for_timeout(350);z=pg.evaluate(BOX,'#tzm');A(f'{w}x{h} {v}: whole board opens without scrolling',z and z[4]<=1 and z[3]<=h,z)
      q=pg.locator('#tzm .c').nth(2).bounding_box();pg.mouse.move(q['x']+6,q['y']+6);pg.wait_for_timeout(80);z,d=pg.evaluate(BOX,'#tzm'),pg.evaluate(BOX,'#hov');A(f'{w}x{h} {v}: details stand beside the board',z and d and d[0]>=z[2] and d[2]<=w and d[4]<=1,[z,d])
      pg.mouse.move(*hd);pg.wait_for_timeout(450);q=f.locator('.slot .c').first.bounding_box();pg.mouse.move(q['x']+6,q['y']+6);pg.wait_for_timeout(450);z,d=pg.evaluate(BOX,'#tzm'),pg.evaluate(BOX,'#hov');A(f'{w}x{h} {v}: a card on the table shows only its details',not z and d,[z,d])
      pg.evaluate("()=>{TT.U.tpin=+document.querySelector('.foe .slot .c').dataset.id;TT.E('render()')}");pg.mouse.move(*hd);pg.wait_for_timeout(350);A(f'{w}x{h} {v}: pinned details stay alone',pg.evaluate(BOX,'#tpin') and not pg.evaluate(BOX,'#tzm'));pg.evaluate("()=>{TT.U.tpin=null;TT.E('render()')}");pg.mouse.move(w//2,3)
    for v in('panels','rail','open'):pg.evaluate("v=>TT.E('S.tview=`'+v+'`')",v);picks(pg,f'{w}x{h} {v}: ')
    for v in('panels','rail','open'):
      for n in(10,60,250) if w in(1920,1366) else(10,60):
        pg.evaluate(FILL,n);pg.evaluate("v=>{TT.E('S.tview=`'+v+'`');TT.go();TT.E('render()')}",v);pg.wait_for_timeout(450);r=pg.evaluate(SCR);A(f'{w}x{h} {v}, {n} permanents: nothing scrolls',not r,r)
      pg.evaluate("()=>TT.E(`(()=>{for(let j=0;j<6;j++)G.stack.push({id:7001+j,p:1,c:{id:99990+j,k:['Shock','Cryptic Command','Serra Angel'][j%3],o:1,c:1},x:0,pay:{}});G.priority={id:7006,seat:HU,passed:[],seq:1,wait:'stack'};U.wait='stack';render()})()`)");pg.wait_for_timeout(450);r=pg.evaluate(SCR);A(f'{w}x{h} {v}: a deep stack does not scroll',not r,r)
    # pictures that are loaded stay: the same elements move to the new cards, so nothing loads or flashes again
    pg.evaluate("()=>TT.E('(()=>{Object.defineProperty(qst,`sf`,{get:()=>`ok`,set(){}});imgState=`ok`;badI.clear();nCnt.sf=99;for(const p of G.players)for(const i of [...p.bf,...p.hand,...p.cmd])IMG[ik(i)]={u:`data:image/svg+xml;utf8,`+encodeURIComponent(`<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"488\" height=\"680\"><title>`+ik(i)+`</title></svg>`)};render()})()')");pg.wait_for_timeout(600)
    r=pg.evaluate("()=>{const q=()=>[...document.querySelectorAll('.game img[data-k]')],L=q().filter(e=>e.complete&&e.naturalWidth);for(const e of L)e.old=1;TT.E('render()');const M=q();return[L.length,M.filter(e=>e.old).length,M.length]}");A(f'{w}x{h}: loaded pictures stay',r[0]>10 and r[0]==r[1],r)
    pg.close()
  b.close()
print('ok',ok,'failed',bad)
