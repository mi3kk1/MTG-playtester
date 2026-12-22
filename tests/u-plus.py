# Interface tests for ui-plus.js: deck file import, library, editor, drag and drop at the table, shortcuts.
# Run from src after the build: python3 ../tests/u-plus.py
import os,json,tempfile
from playwright.sync_api import sync_playwright
ok=bad=0
def A(n,c,x=''):
  global ok,bad
  if c:ok+=1
  else:bad+=1;print('FAIL',n,x)
COD='''<?xml version="1.0" encoding="UTF-8"?><cockatrice_deck version="1"><deckname>Cockatrice Zombies</deckname>
<zone name="main"><card number="1" name="Sol Ring"/><card number="98" name="Swamp"/></zone><zone name="side"><card number="1" name="Zul Ashur, Lich Lord"/></zone></cockatrice_deck>'''
with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':1440,'height':900});er=[]
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
  pg.on('pageerror',lambda e:er.append(str(e.stack)[:400]))
  pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=20000)
  d=tempfile.mkdtemp();f=os.path.join(d,'zombies.cod');open(f,'w').write(COD)
  # import a Cockatrice file for opponent 2
  with pg.expect_file_chooser() as fc:pg.locator('.seat').nth(2).locator('[data-a=pImp]').click()
  fc.value.set_files(f);pg.wait_for_timeout(500)
  L=pg.evaluate("()=>Object.entries(TT.E('S.lists')).map(([k,l])=>[k,l.n,l.fmt,TT.E('S.seats').indexOf(k)])")
  A('Cockatrice file imported and seated',any(x[1]=='Cockatrice Zombies' and x[2]=='Cockatrice' and x[3]==2 for x in L),L)
  # importing the same file again does not add a second deck
  with pg.expect_file_chooser() as fc:pg.click('[data-a=pImp] >> nth=0')
  fc.value.set_files(f);pg.wait_for_timeout(400)
  A('same file again: no duplicate',pg.evaluate("()=>Object.keys(TT.E('S.lists')).length")==1)
  # simulated games leave the setup page as it was
  pg.evaluate("()=>TT.E('H.pSim()')");pg.select_option('#simn','10');pg.click('[data-a=pSimGo]');pg.wait_for_selector('[data-a=pSimGo]',timeout=120000)
  A('simulated games are counted',pg.evaluate("()=>TT.U.sim.res.n")==10 and 'of 10 games played' in pg.locator('#simr').inner_text())
  pg.click('[data-a=pSimx]')
  # library and editor
  pg.click('[data-a=pLib]');A('library lists decks',pg.locator('.dt').count()>10)
  pg.fill('#plq','zombies');pg.wait_for_timeout(400);A('library search',pg.locator('.dt').count()==1,pg.locator('.dt').count())
  pg.click('.dt >> nth=0 >> [data-a=pEd]');pg.wait_for_timeout(200)
  pg.fill('#edq','dark rit');pg.wait_for_timeout(300);pg.drag_and_drop('#edr .er >> nth=0','#edd');pg.wait_for_timeout(200)
  pg.fill('#edq','lightning bolt');pg.wait_for_timeout(300);A('color filter hides off-color cards',pg.locator('#edr .er').count()==0)
  pg.evaluate("()=>{TT.E(\"U.ed.cards=U.ed.cards.filter(x=>x[0]!=='Swamp')\");TT.E('render()')}");pg.click('[data-a=edFill]');pg.wait_for_timeout(200)
  A('fill up with basic lands',pg.evaluate("()=>TT.E('U.ed.cards.reduce((a,x)=>a+x[1],0)+U.ed.cmd.length')")==100 and pg.evaluate("()=>TT.E('U.ed.cards.find(x=>x[0]===\"Swamp\")?.[1]')")>=20)
  pg.click('[data-a=edTest]');A('test hand shows 7 cards',pg.locator('.ethg .skc').count()==7)
  pg.click('[data-a=edDraw]');A('draw one more card',pg.locator('.ethg .skc').count()==8)
  pg.select_option('#edsn','10');pg.click('[data-a=edSim]');pg.wait_for_selector('[data-a=edSim]',timeout=120000);A('a series runs with the deck being edited','of 10 games played' in pg.locator('#simr').inner_text() and pg.evaluate("()=>TT.U.ed.sm.res.n")==10)
  for w,h in((1440,790),(1920,945),(2560,1300),(3440,1300),(1440,900)):
    pg.set_viewport_size({'width':w,'height':h});pg.evaluate("()=>TT.E('render()')");pg.wait_for_timeout(120)
    r=pg.evaluate("()=>[...document.querySelectorAll('.dlg.ed,.tdl,.tst,.tse')].filter(e=>e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1).map(e=>e.className)")
    A(f'{w}x{h} test side without scrolling',not r,r)
  pg.click('[data-a=edTab][data-k=b]')
  pg.click('[data-a=edSave]');pg.wait_for_timeout(200)
  A('editor saves the added card',pg.evaluate("()=>Object.values(TT.E('S.lists')).some(l=>/\\d+ Dark Ritual/.test(l.t))"))
  # filter by what a card does
  pg.fill('#edq','');pg.uncheck('[data-c=edci]');use=lambda k:(pg.select_option('#eduse',k),pg.evaluate("()=>[...document.querySelectorAll('#edr .er')].map(e=>e.dataset.n)"))[1]
  r=use('gc');A('all 59 game changers are known cards',len(r)==59 and 'Demonic Tutor' in r and 'Sol Ring' not in r,r)
  pg.fill('#edq','tutor');pg.wait_for_timeout(300);r=use('tu');A('tutors','Demonic Tutor' in r and 'Vampiric Tutor' in r and 'Combat Tutorial' not in r,r)
  pg.fill('#edq','c');pg.wait_for_timeout(300)
  for k,y,n in(('co','Counterspell','Cultivate'),('ma','Cultivate','Counterspell'),('tu','Chord of Calling','Campus Guide')):pg.fill('#edq',y);pg.wait_for_timeout(200);r=use(k);pg.fill('#edq',n);pg.wait_for_timeout(200);q=use(k);A('use '+k,y in r and n not in q,[r,q])
  pg.fill('#edq','');pg.wait_for_timeout(200);A('a cut list says so',len(use('dr'))==120 and 'first 120' in pg.locator('#edr').inner_text());use('');pg.check('[data-c=edci]')
  # brackets: the official limits, counted over the whole deck; corrections of a card by the player
  br=lambda cards,combo=0:pg.evaluate("([L,c])=>{const E=TT.U.ed,o=E.cards;E.cards=L.map(n=>[n,1]);E.combo=!!c;TT.E('S.edg=\"br\";render()');const r=document.querySelector('.ebn').textContent;E.cards=o;E.combo=false;TT.E('render()');return r}",[cards,combo])
  pg.set_viewport_size({'width':1920,'height':945});pg.wait_for_timeout(120)
  G=['Demonic Tutor','Rhystic Study','Cyclonic Rift','Necropotence','Vampiric Tutor','Force of Will','Smothering Tithe'];F=['Mox Diamond','Chrome Mox','Mana Vault','Grim Monolith']
  for c,k,w in((['Sol Ring'],0,'1–2'),(G[:1],0,'3'),(G[:3],0,'3'),(G[:4],0,'4'),(G[:6],0,'4'),(G,0,'5'),(F[:1],0,'4'),(F[:3]+G[:3],0,'4'),(F,0,'5'),(['Time Warp'],0,'1–2'),(['Time Warp','Temporal Manipulation'],0,'4'),(['Sol Ring'],1,'4'),(['Armageddon'],0,'5'),(['Blood Moon'],0,'5'),(['Wrath of God','Emrakul, the Promised End'],0,'1–2')):
    r=br(c,k);A(f'bracket {w}: {", ".join(c)}{" + combo" if k else ""}',r==w,r)
  at=lambda n:pg.evaluate("n=>[...document.querySelectorAll('.skg')].find(g=>g.querySelector(`[data-n=\"${n}\"]`))?.querySelector('h3').textContent.split(' ·')[0]",n)
  for g,k,v,a in(('ro','ro','Tutors','Mana'),('ty','ty','Creatures','Instants'),('br','br','m','All others')):
    pg.click(f'[data-a=edGrp][data-k={g}]');w0=at('Dark Ritual');pg.click('#edd [data-n="Dark Ritual"]',position={'x':15,'y':6});pg.select_option(f'.efx [data-k={k}]',v)
    A(f'own {k} for a card',w0==a and at('Dark Ritual')==(v if k!='br' else 'Land denial'),[w0,at('Dark Ritual')])
    A(f'own {k} is kept in the settings',pg.evaluate("()=>JSON.parse(JSON.stringify(TT.E('S.fix')))['Dark Ritual']").get(k)==v)
    if k=='ro':
      pg.keyboard.press('Escape');pg.fill('#edq','dark ritual');pg.wait_for_timeout(200);A('the search follows the own role','Dark Ritual' in use('tu') and 'Dark Ritual' not in use('ma'));use('');pg.fill('#edq','');pg.click('#edd [data-n="Dark Ritual"]',position={'x':15,'y':6})
    pg.select_option(f'.efx [data-k={k}]','');A(f'back to automatic {k}',at('Dark Ritual')==a,at('Dark Ritual'));pg.keyboard.press('Escape')
  A('no correction left over',pg.evaluate("()=>Object.keys(TT.E('S.fix')).length")==0)
  # card stacks: every card is shown, none is cut off, in every grouping and window size; the open card changes the number of copies
  for w,h in((1366,650),(1440,790),(1920,945),(2560,1300),(3440,1300),(1440,900)):
    pg.set_viewport_size({'width':w,'height':h});pg.wait_for_timeout(120)
    for g in('mv','ty','ro','br'):
      pg.click('[data-a=edGrp][data-k=%s]'%g)
      r=pg.evaluate("()=>{const a=document.querySelector('#edd'),q=a.getBoundingClientRect(),C=[...a.querySelectorAll('.skg .skc')];return[C.length,TT.E('U.ed.cards.length'),C.every(c=>{const b=c.getBoundingClientRect();return b.right<=q.right+1&&b.bottom<=q.bottom+1&&b.left>=q.left-1}),a.scrollHeight<=a.clientHeight+1&&a.scrollWidth<=a.clientWidth+1]}")
      A(f'{w}x{h} stacks by {g}: whole deck visible',r[0]==r[1]>0 and r[2] and r[3],r)
  pg.click('#edd [data-n="Dark Ritual"]',position={'x':15,'y':6});pg.click('.edpb [data-a=edAdd]')
  A('open card: one more copy, marked as too many',pg.evaluate("()=>TT.E('U.ed.cards.find(x=>x[0]===\"Dark Ritual\")[1]')")==2 and pg.locator('#edd .skc.warn[data-n="Dark Ritual"]').count()==1)
  pg.click('.edpb [data-a=edDec]');pg.keyboard.press('Escape');A('Esc closes only the open card',pg.locator('.edfl.on').count()==0 and pg.locator('.ed').count()==1)
  pg.click('[data-a=edGrp][data-k=mv]')
  b0=[float(x) for x in pg.evaluate("()=>[...document.querySelectorAll('.ecv>div')].map(e=>[+e.querySelector('b').textContent||0,e.querySelector('i').offsetHeight]).filter(x=>x[0]).flat()")]
  k=max(range(0,len(b0),2),key=lambda i:b0[i]);A('mana curve: bars follow the numbers',all(abs(b0[i+1]-b0[k+1]*b0[i]/b0[k])<=2 for i in range(0,len(b0),2)),b0)
  pg.click('[data-a=edSave]');pg.wait_for_timeout(200)
  pg.click('[data-a=edClose]');pg.keyboard.press('Escape')
  # drag and drop at the table
  pg.evaluate("()=>{TT.neu();TT.E('S.tempo=\"k\"');TT.L('Swamp',3);TT.put('Swamp','hand');TT.put('Grizzly Bears','bf');TT.put('Dark Ritual','hand');TT.put('Phyrexian Arena','hand');TT.go()}")
  pg.wait_for_timeout(200)
  def drag(s,t):
    a=pg.locator(s).first.bounding_box();z=pg.locator(t).first.bounding_box()
    pg.mouse.move(a['x']+20,a['y']+20);pg.mouse.down();pg.mouse.move(a['x']+40,a['y']+10,steps=3);pg.mouse.move(z['x']+z['width']/2,z['y']+z['height']/2,steps=8);pg.mouse.up();pg.wait_for_timeout(250)
  drag('.hand [title="Swamp"]','.fld');A('drag land onto battlefield plays it',pg.evaluate("()=>TT.hat('Swamp')")==4)
  drag('.hand [title="Phyrexian Arena"]','.fld');A('drag spell onto battlefield casts it',pg.evaluate("()=>TT.hat('Phyrexian Arena')")==1)
  drag('.hand [title="Dark Ritual"]','.pile.zgy');A('drag to graveyard',pg.evaluate("()=>TT.G.players[0].gy.some(i=>i.k==='Dark Ritual')"))
  drag('.fld [title="Grizzly Bears"]','.foe >> nth=1');A('drag creature onto opponent declares it as attacker',pg.evaluate("()=>TT.U.mode?.k==='atk'&&Object.values(TT.U.mode.atk)[0]===2"))
  pg.click('[data-a=atkgo]');pg.wait_for_timeout(300)
  A('click after drag still works: attack declared',pg.evaluate("()=>TT.G.atkd===TT.G.turns"),pg.evaluate("()=>TT.G.log.slice(-4).map(l=>l.s)"))
  # out of the graveyard window
  pg.evaluate("()=>{TT.put('Serra Angel','gy');TT.go()}");pg.click('.pile.zgy');pg.wait_for_timeout(200)
  drag('.dlg [title="Serra Angel"]','.fld');A('drag from the graveyard window onto the battlefield',pg.evaluate("()=>TT.hat('Serra Angel')")==1)
  pg.keyboard.press('Escape')
  # shortcuts
  pg.keyboard.press('?');A('? opens the shortcut help',pg.locator('#khelp').count()==1);pg.keyboard.press('Escape')
  pg.keyboard.press('l');A('L opens the log',pg.locator('.dlg .logs').count()==1);pg.keyboard.press('l')
  # phase bar and concede
  pg.evaluate("()=>{TT.neu();TT.put('Grizzly Bears');TT.go()}");pg.wait_for_timeout(200)
  pg.click('.ph button:has-text("Combat")');A('phase bar: Combat starts the attack',pg.evaluate("()=>TT.U.mode?.k")=='atk')
  pg.keyboard.press('Escape');pg.click('[data-a=more]');pg.click('[data-a=pConc]');pg.click('[data-a=pConc]');pg.wait_for_timeout(300)
  A('concede ends the game for you',pg.evaluate("()=>TT.G.players[0].dead"))
  # main menu, settings, tutorial
  pg.evaluate("()=>TT.E(\"U.view='home';render()\")");A('main menu shows the modes',pg.locator('.mt').count()>=6)
  pg.click('[data-a=mSolo]');A('Play solo opens the seats',pg.locator('.seat').count()==4)
  pg.keyboard.press('Escape');A('Esc goes back to the main menu',pg.locator('.mt').count()>=6)
  pg.click('[data-a=mSet]');pg.select_option('#hsort','mv');A('settings change is saved',pg.evaluate("()=>TT.E('S.hsort')")=='mv')
  pg.click('[data-a=mHome]');pg.click('[data-a=mTut]');pg.wait_for_selector('#tut')
  for i in range(3):pg.click('#tut [data-t=tutNext]')
  A('tutorial waits for a land',pg.locator('#tut h3').inner_text()=='Play a land')
  pg.locator('.hand .c').filter(has_text=pg.evaluate("()=>document.querySelector('#tut p b').innerText")).first.dblclick();pg.wait_for_timeout(700)
  A('tutorial moves on after the land',pg.locator('#tut h3').inner_text()=='Life and mana',pg.locator('#tut h3').inner_text())
  pg.click('#tut [data-t=tutEnd]');A('tutorial can be left',pg.locator('#tut').count()==0)
  A('no script errors',not er,er[:2])
  b.close()
print('ok',ok,'failed',bad)
