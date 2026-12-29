# The X box of an ability and of a spell: typing keeps the focus, and the first click on the button counts.
# Usage: cd src && python3 ../tests/u-x.py   (after a build)
import os,sys
from playwright.sync_api import sync_playwright
ok=bad=0
def A(n,c,x=''):
  global ok,bad
  if c:ok+=1
  else:bad+=1;print('FAIL',n,x)
with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':1440,'height':900});er=[]
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort());pg.on('pageerror',lambda e:er.append(str(e)[:300]))
  pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=30000)
  def table(code):
    pg.evaluate("()=>TT.neu('rith','shil')");pg.evaluate("c=>{TT.E(\"S.tempo='k'\");(new Function('P','Q','G','TT',c))(TT.G.players[0],TT.G.players[1],TT.G,TT);TT.go()}",code);pg.wait_for_timeout(200);pg.mouse.move(5,5)
  def write(txt):
    pg.click('#xv',click_count=3)
    for ch in txt:pg.keyboard.type(ch);pg.wait_for_timeout(40)
    return pg.evaluate("()=>[document.activeElement.id,document.querySelector('#xv').value]")
  # Drana with 14 Swamps: X up to 12, aimed at an opponent's creature
  table("TT.put('Drana, Kalastria Bloodchief');TT.L('Swamp',14);TT.put('Craw Wurm','bf',1)")
  pg.click('.fld [title="Drana, Kalastria Bloodchief"]')
  r=write('12');A('typing keeps the box and the order of the digits',r==['xv','12'],r)
  pg.keyboard.press('Backspace');pg.keyboard.press('Backspace');pg.keyboard.type('3');r=pg.evaluate("()=>document.querySelector('#xv').value");A('deleting and typing again',r=='3',r)
  pg.click('button[data-a=abil]');r=pg.evaluate("()=>TT.G.players[0].tr.map(t=>t.x)");A('ability: the first click counts',r[:1]==[3],r)
  c=pg.locator('.foe .c.ok[title="Craw Wurm"]');A("an opponent's creature can be the target",c.count()==1,c.count())
  if c.count():c.first.click()
  for _ in range(12):
    if pg.evaluate("()=>!!TT.G.players[0].bf[0].mp"):break
    m=pg.locator('.mb:not([disabled])')
    if m.count():m.first.click()
    pg.wait_for_timeout(150)
  r=pg.evaluate("()=>[TT.G.players[0].bf[0],TT.G.players[1].bf.find(i=>i.k==='Craw Wurm')].map(i=>[i?.mp||0,i?.mq||0])");A('Drana +3/+0, Craw Wurm -0/-3',r==[[3,0],[0,-3]],r)
  # a spell with X
  table("TT.put('Blaze','hand');TT.L('Mountain',8)")
  pg.click('.hand [title="Blaze"]');write('4');pg.locator('button[data-a=cast]:not([disabled])').first.click();pg.wait_for_timeout(100)
  r=pg.evaluate("()=>[TT.G.players[0].hand.some(i=>i.k==='Blaze'),TT.G.players[0].bf.filter(i=>i.tap).length]");A('spell: the first click counts, X = 4 costs five mana',r==[False,5],r)
  # "-X" of a planeswalker: the box starts with the whole loyalty, a smaller X is paid as typed
  table("TT.put('Chandra, Awakened Inferno','bf',0,{loy:6});TT.put('Craw Wurm','bf',1)")
  pg.click('.fld [title="Chandra, Awakened Inferno"]');r=pg.evaluate("()=>document.querySelector('#xv')?.value");A('planeswalker: X starts with its loyalty',r=='6',r)
  write('4');pg.locator('button[data-a=abil]',has_text='X').first.click()
  r=pg.evaluate("()=>[TT.G.players[0].tr.map(t=>t.x),TT.G.players[0].bf[0].loy]");A('planeswalker: X = 4 costs four loyalty',r==[[4],2],r)
  A('no page error',not er,er);b.close()
print('ok',ok,'failed',bad);sys.exit(1 if bad else 0)
