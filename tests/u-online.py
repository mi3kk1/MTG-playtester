# What the table shows in an online game while others decide: details, arrows, menu, shortcuts, hand highlights.
# Usage: cd src && python3 ../tests/u-online.py   (after a build)
import json,os,time
from playwright.sync_api import sync_playwright
ok=bad=0
def A(n,c,x=''):
  global ok,bad
  if c:ok+=1
  else:bad+=1;print('FAIL',n,x)
GAME="""()=>TT.E(`(()=>{const mk=['Ann','Ben','Cal'].map((n,j)=>({name:n,ai:false,deck:parseDeck(preList(['shil','rith','hamza'][j]))}));
 newGame(mk,{lvl:0,stop:'smart',start:'me'});G.prompts=[];G.stack=[];G.tasks=[];G.active=1;G.mine=2;G.turns=G.round=1;G.net={ids:['a','b','c']};
 for(const p of G.players){p.tr=[];p.bf=[];p.hand=[];p.land=0;for(const k of ['Forest','Grizzly Bears','Serra Angel'])TT.put(k,'bf',p.i);for(const k of ['Forest','Forest'])TT.put(k,'hand',p.i)}window.BASE=JSON.stringify(G)})()`)"""
SOCK="""()=>{window.SK=[];window.WebSocket=class{constructor(){this.readyState=1;SK.push(this)}send(){}close(){}};window.rx=m=>SK.at(-1).onmessage({data:JSON.stringify(m)});
 TT.E('ON.avail=true;ON.me="a";onConnect()');rx({t:'room',code:'ABCDEF',host:'a',playing:true,seats:['a','b','c'].map(id=>({id,name:id,online:true,ready:true})),ai:[],watch:[]})}"""
with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':1920,'height':1080});er=[];pg.set_default_timeout(5000)
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort());pg.on('pageerror',lambda e:er.append(str(e)[:300]))
  pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=30000);pg.add_style_tag(content='#toast{display:none!important}')
  pg.evaluate(SOCK);pg.evaluate(GAME);n=[0]
  def view(js='',seat=0):  # a new decision with every view, as when others act
    n[0]+=1;pg.evaluate("([js,n,seat])=>{const G=JSON.parse(BASE);G.decisionId=n;new Function('G',js)(G);rx({t:'view',seq:n,seat,g:G})}",[js,n[0],seat]);pg.wait_for_timeout(120)
  lit=lambda:pg.locator('.hand .c.ok').count()
  view();A('another player\'s main phase lights no hand card',lit()==0,lit())
  view('G.active=0;G.mine=1');A('my own main phase does',lit()==2,lit())
  for t in('disc','bottom','top'):
    view(f"G.prompts=[{{t:'{t}',h:1,n:1,s:'x'}}]");A(t+': someone else chooses, my hand stays dark',lit()==0,lit())
    view(f"G.prompts=[{{t:'{t}',h:0,n:1,s:'x'}}]");A(t+': my own choice lights my hand',lit()==2,lit())
  view();c=pg.locator('.fld .c[data-id]:has-text("Serra Angel")').first;c.click();A('a click opens the details',pg.locator('#tpin').count()==1)
  view();A('the details stay open when others act',pg.locator('#tpin').count()==1);pg.click('#tpin [data-a=tunpin]');view();A('closed stays closed',pg.locator('#tpin').count()==0)
  pg.mouse.move(5,5);c.hover();A('pointing shows the details',pg.evaluate("document.querySelector('#hov').className")=='on')
  r=pg.evaluate("()=>{const G=JSON.parse(BASE);G.decisionId=999;TT.E('render()');return document.querySelector('#hov').className}");A('they are back within the same redraw',r=='on',r)
  view("const s=G.players[1].bf[1],u=G.players[1].bf[2];G.players[1].tr=[{id:9e6,n:'Grizzly Bears',s:s.id,f:{tr:'n',op:'K',a:[]},it:{subj:{id:u.id}}}]")
  A('another player\'s waiting trigger is drawn','triggers' in pg.locator('#arr span').all_inner_texts(),pg.locator('#arr').inner_text())
  # someone who only watches sees the table from the first seat, but is nobody at it: that player's waiting effect comes without its card
  view("G.active=0;G.decisionSeat=0;G.players[0].tr=[{id:9e6,n:'Grizzly Bears',s:1,f:{tr:'n',op:'K',a:[]},it:{}}]",-1)
  A('a spectator sees the table while the first player chooses',not er and pg.locator('.game .who').count()==1,er[:1])
  w=pg.locator('.game .who').inner_text();A('nothing calls the spectator to act','You' not in w and pg.locator('.tpri.me').count()==0,w)
  view("G.players[1].tr=[{id:9e6,n:'Grizzly Bears',s:G.players[1].bf[1].id,f:{tr:'n',op:'K',a:[]},it:{subj:{id:G.players[1].bf[2].id}}}]")
  # arrows have the colour of the player they come from, whatever they do
  C="()=>[...new Set([...document.querySelectorAll('#arr path[stroke]')].map(e=>e.getAttribute('stroke')))]"
  SEAT=['#56B4E9','#E69F00','#CC79A7']
  A('a waiting trigger has the colour of its player',pg.evaluate(C)==[SEAT[1]],pg.evaluate(C))
  for v in('panels','rail','open'):
    pg.evaluate("v=>TT.E('S.tview=`'+v+'`')",v)
    for w in(0,1,2):
      t=(w+1)%3 if w else 1
      view(f"const s=G.players[{w}].bf[1],u=G.players[{t or 1}].bf[2];G.active={w};G.stack=[{{id:7e6,p:{w},c:s,trig:1,fx:[{{tr:'k',op:'K',a:['c','d'],tg:u.id}}]}}]")
      if os.environ.get('SHOT') and v=='panels':pg.screenshot(path=os.environ['SHOT']+f'.arrow{w}.png')
      A(f'{v}: a target arrow has the colour of seat {w}',pg.evaluate(C)==[SEAT[w]],pg.evaluate(C))
    view("const s=G.players[1].bf[1],u=G.players[0].bf[2];G.stack=[{id:7e6,p:1,c:s,trig:1,fx:[{tr:'k',op:'K',a:['c','d'],tg:u.id}]}]")
    A(v+': the same colour when it hits my card',pg.evaluate(C)==[SEAT[1]],pg.evaluate(C));A(v+': the arrow says what happens',pg.locator('#arr>span').all_inner_texts()==['destroys'])
    view("G.cb={p:1,atks:G.players[1].bf.slice(1).map((a,k)=>({id:a.id,def:k*2})),bl:{}}")
    A(v+': attacks have one colour and one label',pg.evaluate(C)==[SEAT[1]] and pg.locator('#arr>span').all_inner_texts()==['attacks'],(pg.evaluate(C),pg.locator('#arr>span').all_inner_texts()))
    if os.environ.get('SHOT') and v=='panels':pg.screenshot(path=os.environ['SHOT']+'.arrow3.png')
  # a spell has no card on the table: its target is outlined and says what happens, in the colour of the caster
  TG="()=>[...document.querySelectorAll('.tgd')].map(e=>[+(e.dataset.id||e.dataset.pl),getComputedStyle(e).outlineStyle,getComputedStyle(e).outlineColor])";RGB='rgb(230, 159, 0)'
  SP="G.stack=[{id:7e6,p:1,c:{id:7e6+1,k:'Swords to Plowshares',o:1,c:1},fx:[{tr:'S',op:'K',a:['c','x'],%s}]}]"
  for v in('panels','rail','open'):
    pg.evaluate("v=>TT.E('S.tview=`'+v+'`')",v)
    for t in(0,2):
      view(SP%f'tg:G.players[{t}].bf[2].id');w=pg.evaluate(f"JSON.parse(BASE).players[{t}].bf[2].id");r=pg.evaluate(TG)
      A(f'{v}: the target of a spell is marked (seat {t})',r==[[w,'solid',RGB]] and pg.locator('.tgm').all_inner_texts()==['exiles'],(r,pg.locator('.tgm').all_inner_texts()))
    view(SP%'tgs:[G.players[0].bf[1].id,G.players[2].bf[1].id]');A(v+': several targets are all marked',len(pg.evaluate(TG))==2,pg.evaluate(TG))
    view(SP%'tf:2');A(v+': so is a player',[x[0] for x in pg.evaluate(TG)]==[2],pg.evaluate(TG))
    view();A(v+': the marks go with the spell',pg.evaluate(TG)==[] and pg.locator('.tgm').count()==0)
  pg.evaluate("TT.E('S.tview=`panels`')")
  # combat asks everyone at once: my decision, my blocks survive what others do, and one button passes for the combat
  CB="G.open=[0,2];G.decisionSeat=0;G.active=1;G.mine=0;G.step='declareBlockers';G.cb={p:1,atks:[{id:G.players[1].bf[1].id,def:0},{id:G.players[1].bf[2].id,def:2}],bl:%s,s:0};"
  view(CB%'{}'+"G.prompts=[{t:'block',h:0},{t:'block',h:2}]");same=n[0]
  pg.evaluate("()=>{const g=TT.G,b=g.players[0].bf[1].id,a=g.players[1].bf[1].id;TT.E(`H.sel({id:${b}});H.blk({id:${a}})`)}")
  BL="JSON.stringify(Object.values(TT.G.cb.bl).map(l=>l.map(x=>TT.E(`byId(${x}).c`))))"
  A('my block is chosen',pg.evaluate(BL)=='[[0]]',pg.evaluate(BL));n[0]=same-1
  pg.evaluate("([js,n,s])=>{const G=JSON.parse(BASE);G.decisionId=n;new Function('G',js)(G);rx({t:'view',seq:s,seat:0,g:G})}",[CB%'{[G.players[1].bf[2].id]:[G.players[2].bf[1].id]}'+"G.prompts=[{t:'block',h:0}]",same,same+1]);n[0]=same+1;pg.wait_for_timeout(120)
  A('it stays when another player confirms theirs',sorted(json.loads(pg.evaluate(BL)))==[[0],[2]],pg.evaluate(BL))
  ST="G.tasks=[{t:'stp',k:4,p:1,w:[0,2],bw:1}];"
  view(CB%'{}'+ST);A('one button passes for the whole combat',pg.locator('[data-a=passc]').count()==1)
  if os.environ.get('SHOT'):pg.screenshot(path=os.environ['SHOT']+'.combat.png')
  view(CB.replace('G.open=[0,2];G.decisionSeat=0','G.open=[1,2];G.decisionSeat=1')%'{}'+ST.replace('[0,2]','[1,2]'));A('the bar names everyone the table waits for','Ben, Cal' in pg.locator('#netbar').inner_text(),pg.locator('#netbar').inner_text())
  view("G.tasks=[{t:'stp',k:1,p:1,w:[0]}];G.active=1;G.mine=0");A('not at stops outside combat',pg.locator('[data-a=pass]').count()==1 and pg.locator('[data-a=passc]').count()==0)
  # stops for this combat: a button per step, the pass button says where it ends, on the phone they show up with the combat
  FB="()=>[...document.querySelectorAll('.tsfb')].map(e=>[e.getAttribute('aria-label'),e.classList.contains('on'),e.classList.contains('now')])"
  for w,h in((1920,1080),(1300,850),(390,844)):
    pg.set_viewport_size({'width':w,'height':h});n1=f' ({w}x{h})'
    view(CB%'{}'+"G.cstop={0:6};G.tasks=[{t:'stp',k:4,p:1,w:[0,2],beforeBlocks:true,cs:1}];")
    if w<900:pg.locator('[data-a=tstops]').first.click() # a phone keeps the stops in a sheet
    r=pg.evaluate(FB)
    A('the stops of this combat'+n1,r==[['Before blocks',False,True],['Before damage',True,False],['After damage',True,False]],r)
    A('the pass button names the stop'+n1,pg.locator('[data-a=passc]').first.inner_text().strip()=='Pass until before damage',pg.locator('[data-a=passc]').all_inner_texts())
    A('the stops are not cut off'+n1,pg.evaluate("()=>[...document.querySelectorAll('.tsfb')].every(e=>{const r=e.getBoundingClientRect(),m=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.right<=innerWidth&&r.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth+1&&e.contains(m)})"))
    if os.environ.get('SHOT'):pg.screenshot(path=os.environ['SHOT']+f'.stops{w}.png')
    pg.evaluate("()=>{window.OUT=[];SK.at(-1).send=x=>OUT.push(JSON.parse(x))}");pg.locator('.tsfb').first.click();r=pg.evaluate("OUT.filter(m=>m.n==='stops').map(m=>m.a.c)")
    A('a click sends the stop'+n1,r==[7],r)
    if w<900:pg.locator('.pss .pcl').click()
  pg.set_viewport_size({'width':1920,'height':1080})
  # tools by hand: not on the table online, unless the host has operator mode on
  HB="[data-a=life],[data-a=pool],[data-a=tok],[data-a=draw1],[data-a=untapall],[data-a=put],[data-a=mv],[data-a=ctr],[data-a=pt],[data-a=cpy],[data-a=tmp],[data-a=free],[data-a=adj],[data-a=fog],[data-a=steal],[data-a=dmg]"
  def tools(js):
    n2=0
    for do in("H.pl({p:0})","H.pl({p:1})","U.more=1;render()","U.sel=G.players[0].bf[1].id;U.mo=1;render()","U.sel=G.players[0].hand[0].id;U.mo=1;render()","U.sel=G.players[1].bf[1].id;U.mo=1;render()"):
      view(js);pg.evaluate("d=>TT.E('U.pl=null;U.sel=null;U.more=0;U.mo=0;render();'+d)",do);n2+=pg.locator(HB).count()
    pg.evaluate("TT.E('U.pl=null;U.sel=null;U.more=0;U.mo=0;render()')");return n2
  MY="G.active=0;G.mine=1;"
  SAC="G.prompts=[{t:'sac',h:0,n:1,ts:'c',s:'Test',sacGroup:1}];"
  view(SAC);A('a forced sacrifice has no way out by hand online',pg.locator('[data-a=skip]').count()==0 and pg.locator('[data-a=picked]').count()==1)
  view(SAC+'G.op=0;');A('with operator mode it has one',pg.locator('[data-a=skip]:has-text("Prevented")').count()==1)
  n0=tools(MY);A('no tools by hand online',n0==0,n0);n0=tools(MY+"G.op=0;");A('operator mode brings them back',n0>20,n0)
  view(MY);pg.evaluate("TT.E('U.sel=G.players[0].bf[0].id;render()')");A('a land still taps for mana',pg.locator('[data-a=tap]').count()==1)
  view(CB%'{}'+"G.prompts=[{t:'block',h:0}]");A('nobody can prevent the damage by hand',pg.locator('[data-a=fog]').count()==0 and pg.locator('[data-a=blkgo]').count()==1)
  # lost life: a banner for mine, the amount next to an opponent's life
  LH="G.lhn=%d;G.lh=[{id:%d,p:%d,n:4,src:'%s',by:%d}];G.players[%d].life-=4;"
  bn=lambda:pg.locator('.lhb').all_inner_texts();fm=lambda k:pg.locator(f'.foe[data-pl="{k}"] .lfm').all_inner_texts()
  view();A('nothing lost, no banner',bn()==[] and pg.locator('.lfm').count()==0)
  view(LH%(1,1,0,'combat damage',1,0));t=' '.join(bn());A('my loss has a banner with amount and source','−4' in t and 'Combat · Ben' in t,t);A('the screen flashes',pg.locator('#lhit>i').count()==1)
  view(LH%(1,1,0,'combat damage',1,0));A('it stays while others act',len(bn())==1);A('and lets clicks through',pg.evaluate("getComputedStyle(document.querySelector('#lhit')).pointerEvents")=='none')
  pg.wait_for_timeout(5200);A('and goes away by itself',bn()==[],bn())
  view();A('going back a step shows nothing',bn()==[] and pg.locator('.lfm').count()==0)
  view(LH%(1,1,0,'life payment',0,0));A('a cost I pay has no banner',bn()==[],bn())
  view();view(LH%(1,1,2,'Lightning Bolt',1,2));A('an opponent\'s loss stands next to their life',fm(2)==['−4'] and fm(1)==[] and bn()==[],(fm(2),fm(1)))
  view('G.lhn=1;G.players[2].life=36;G.players[0].life=38');A('life changed by hand is shown too','−2' in ' '.join(bn()),bn())
  view();pg.mouse.move(5,5)
  for k,f in(('m',"/Menu/.test(document.querySelector('#pop h3')?.innerText||'')"),('g',"TT.U.dlg?.z==='gy'"),('x',"TT.U.dlg?.z==='ex'"),('l',"TT.U.dlg?.z==='log'"),('?',"!!document.querySelector('#khelp')")):
    pg.keyboard.press(k);A('shortcut '+k+' while others decide',pg.evaluate(f));pg.evaluate("()=>{document.querySelector('#khelp')?.remove();TT.U.dlg=null;TT.U.more=0;TT.E('render()')}")
  h=pg.locator('.hand .c').first;H="document.querySelector('#hov').className";h.hover();A('pointing at a hand card shows nothing at first',pg.evaluate(H)=='')
  pg.keyboard.press('h');A('H shows its details at once',pg.evaluate(H)=='on');A('the choice is kept',pg.evaluate("JSON.parse(localStorage['ctt.setup']).hhov")==True)
  view();A('they stay when others act',pg.evaluate(H)=='on')
  if os.environ.get('SHOT'):pg.screenshot(path=os.environ['SHOT']+'.hand.png')
  pg.mouse.move(5,5);pg.click('#menu');A('the menu has the switch',pg.locator('#pop [data-a=thov][aria-pressed=true]').count()==1)
  if os.environ.get('SHOT'):pg.screenshot(path=os.environ['SHOT']+'.menu.png')
  pg.click('#pop [data-a=thov]');A('and switches it off',pg.locator('#pop [data-a=thov][aria-pressed=false]').count()==1);pg.click('#menu');h.hover();A('off again',pg.evaluate(H)=='');pg.mouse.move(5,5)
  pg.click('#menu');A('no moves in the menu while others decide',pg.locator('#pop [data-a=draw1],#pop [data-a=pConc]').count()==0)
  pg.click('#pop [data-a=pHelp]');A('the shortcuts button works',pg.locator('#khelp').count()==1)
  pg.evaluate("()=>document.querySelector('#khelp')?.remove()")
  for v in('panels','rail','open'):
    pg.evaluate("v=>{TT.E('S.tview=`'+v+'`');TT.U.tlog=true;TT.E('render()')}",v)
    A(v+': the log starts below the online bar',pg.evaluate("()=>document.querySelector('.tdrw').getBoundingClientRect().top>=document.querySelector('#netbar').getBoundingClientRect().bottom-1"))
    pg.click('.tdrw [data-a=tlog]')
  # countdown bars run out on the screen, also with reduced motion (Windows: animation effects off) and in the first view after a reconnect
  W="()=>[...document.querySelectorAll('.mwbar')].map(e=>e.firstChild.getBoundingClientRect().width/e.getBoundingClientRect().width)"
  for rm in('no-preference','reduce'):
    q=b.new_page(viewport={'width':1920,'height':1080},reduced_motion=rm);q.set_default_timeout(5000);q.on('pageerror',lambda e:er.append(str(e)[:300]))
    q.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    q.goto('file://'+os.path.abspath('out/test.html'));q.wait_for_selector('.seat',timeout=30000);q.evaluate(SOCK);q.evaluate(GAME);q.evaluate("()=>{TT.U.view='setup'}")
    for k,(v,seat) in enumerate((v,s) for v in('panels','rail','open') for s in(0,2)):
      q.evaluate("""([n,v,seat])=>{TT.E('S.tview=`'+v+'`');const G=JSON.parse(BASE),id=5000+n;G.decisionId=n;G.stack=[{id,p:1,c:G.players[1].bf[1],trig:1,fx:[{tr:'k',op:'D',a:['1','Y']}],mw:[seat],mwl:4000,mwt:5000}];
       G.priority={id,seat,wait:'moment',seq:n};G.mom=[5,5,5];rx({t:'view',seq:n,seat:0,g:G})}""",[k+1,v,seat]);q.wait_for_timeout(100)
      x=q.evaluate(W);q.wait_for_timeout(400);y=q.evaluate(W)
      A(f'the time bar runs out ({rm}, {v}, '+('my window)' if seat==0 else 'someone else\'s)'),len(x)>0 and len(x)==len(y) and all(.6<i<.85 and j<i-.04 for i,j in zip(x,y)),(x,y))
    q.close()
  # the table page before the game: everyone's commander with its picture
  pics=[];PNG=bytes.fromhex('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360606060000000050001a5f645400000000049454e44ae426082')
  def sf(r):
    q=r.request
    if 'collection' not in q.url:return r.fulfill(content_type='image/png',body=PNG)
    N=[x['name'] for x in json.loads(q.post_data)['identifiers']];pics.extend(N);time.sleep(.3)
    r.fulfill(headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'},json={'data':[{'name':n,'image_uris':{'normal':'https://cards.scryfall.io/normal/front/a/b/x.jpg'}} for n in N]})
  pg=b.new_page(viewport={'width':1920,'height':1080});pg.on('pageerror',lambda e:er.append(str(e)[:300]));pg.set_default_timeout(5000)
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else sf(r) if 'scryfall' in r.request.url else r.abort())
  pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=30000);pg.evaluate(SOCK.replace('playing:true','playing:false'))
  pg.fill('#chin','typing');pg.focus('#chin')
  room="cmd=>rx({t:'room',code:'ABCDEF',host:'a',playing:false,seats:[{id:'a',name:'Ann',online:true,deck:'Mine'},{id:'b',name:'Ben',online:true,deck:'Goblins',cmd}],ai:[{name:'Bot',deck:'Birds',cmd:['Talrand, Sky Summoner']},{name:'Computer',deck:'Random deck'}]})"
  pg.evaluate(room,['Krenko, Mob Boss']);C=pg.locator('.onp li')
  for i,n in((0,'Krenko, Mob Boss'),(1,'Talrand, Sky Summoner')):A('the table shows '+n,C.nth(i).locator(f'.lobc .c[aria-label^="{n}"]').count()==1,C.nth(i).inner_html()[:300])
  A('a random deck keeps its card back',C.nth(2).locator('.lobb').count()==1 and C.nth(2).locator('.lobc .c').count()==0)
  try:pg.wait_for_selector('.onp li:nth-child(1) .lobc img',timeout=4000);pg.wait_for_selector('.onp li:nth-child(2) .lobc img',timeout=4000);got=True
  except Exception:got=False
  A('the pictures arrive while I type in the chat',got,pics);A('the chat keeps text and focus',pg.input_value('#chin')=='typing' and pg.evaluate("document.activeElement.id")=='chin')
  pg.evaluate(room,['Hamza, Guardian of Arashin']);A('another deck, another commander',C.nth(0).locator('.lobc .c[aria-label^="Hamza"]').count()==1)
  if os.environ.get('SHOT'):pg.wait_for_timeout(1500);pg.screenshot(path=os.environ['SHOT']+'.lobby.png')
  pg=b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:er.append(str(e)[:300]));pg.set_default_timeout(5000)
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
  pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=30000);pg.add_style_tag(content='#toast{display:none!important}')
  for w,h in((1920,1080),(390,844)):
    n=f' ({w}x{h})';pg.set_viewport_size({'width':w,'height':h})
    pg.evaluate("()=>{TT.neu();TT.put('Admiral Brass, Unsinkable','bf',0,{sick:1});TT.put('Fathom Fleet Captain','gy');TT.go()}")
    pg.locator('[data-a=combat]:visible').first.click();pg.wait_for_timeout(200)
    A('combat without a creature that can attack'+n,pg.evaluate("TT.G.step")=='beginCombat',pg.evaluate("TT.G.step"))
    pg.evaluate("()=>{TT.neu();TT.put('Grizzly Bears');TT.go()}")
    pg.click('.c[aria-label^="Grizzly Bears"]');pg.locator('[data-a=mo]:visible').first.click();pg.wait_for_selector('#ptp')
    A('the stats fields fit'+n,pg.evaluate("()=>{const r=document.querySelector('[data-a=pt]').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}"))
    if os.environ.get('SHOT'):pg.screenshot(path=os.environ['SHOT']+f'.stats{w}.png')
    pg.fill('#ptp','7');pg.fill('#ptq','5');pg.press('#ptq','Enter');pg.wait_for_timeout(200)
    A('stats set by hand'+n,pg.locator('.c[aria-label^="Grizzly Bears"]').first.inner_text().replace(' ','').find('7/5')>=0,pg.locator('.c[aria-label^="Grizzly Bears"]').first.inner_text())
    pg.evaluate("()=>{TT.neu();const D=[...(TT.E('DB').values?TT.E('DB').values():Object.values(TT.E('DB')))].filter(c=>c&&c.un&&c.fx),a=D.find(c=>c.cr),z=D.find(c=>/^Enchantment$/.test(c.t)&&!c.kw&&!c.mana&&c.fx.every(f=>f.op==='?'));TT.put(a.n);TT.put(z.n);TT.go()}")
    A('labels: partly automatic, or by hand if nothing runs'+n,sorted(set(pg.locator('.hd1').all_inner_texts()))==['by hand','partly automatic'],pg.locator('.hd1').all_inner_texts())
    A('the label stays inside its card'+n,pg.evaluate("()=>[...document.querySelectorAll('.hd1')].every(e=>e.scrollWidth<=e.clientWidth+1)"))
  A('no script errors',not er,er[:3]);b.close()
print('ok',ok,'failed',bad);raise SystemExit(bad>0)
