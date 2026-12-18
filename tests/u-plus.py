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
  pg.click('[data-a=edTest]');A('test hand shows 7 cards',pg.locator('.ethg .c').count()==7)
  pg.click('[data-a=edSave]');pg.wait_for_timeout(200)
  A('editor saves the added card',pg.evaluate("()=>Object.values(TT.E('S.lists')).some(l=>/\\d+ Dark Ritual/.test(l.t))"))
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
