# Choices of the engine answered on the table: P.optionTargets names a card or a player for every option of a rulePick.
# Usage: cd src && python3 ../tests/u-target.py   (after a build); single window sizes: ... u-target.py 1920x945 390x844
import os,sys
from playwright.sync_api import sync_playwright
ok=bad=0;ONLY=sys.argv[1:]
def A(n,c,x=''):
  global ok,bad
  if c:ok+=1
  else:bad+=1;print('FAIL',n,x)
# four players, this browser in seat hu; two equal Angels per player, cards with the engine's object numbers
GAME="""([hu,n])=>TT.E(`(()=>{const mk=['Ann','Ben','Cal','Dee'].map((n,j)=>({name:n,ai:j!==${hu},deck:parseDeck(preList(['shil','rith','hamza','iroas'][j]))}));
 newGame(mk,{lvl:0,stop:'smart',start:'me'});U=U0();undo=[];advance();HU=${hu};S.tempo='0';S.tmom=0;S.tview='panels';G.prompts=[];G.stack=[];G.tasks=[];G.tr=[];G.active=${hu};G.mine=${hu}+1;G.turns=G.round=1;
 const C=['Serra Angel','Serra Angel','Grizzly Bears','Craw Wurm','Hill Giant','Air Elemental','Shivan Dragon','Goblin King','Llanowar Elves','Baneslayer Angel'];
 for(const p of G.players){p.tr=[];p.bf=[];TT.put('Forest','bf',p.i);for(let j=0;j<${n};j++)TT.put(C[j%C.length],'bf',p.i);for(const i of p.bf)i.objectId=i.id+5000}render()})()`)"""
# the prompt as the engine leaves it: every creature and every player
ASK="""()=>TT.E(`(()=>{const T=[...G.players.flatMap(p=>p.bf.filter(i=>card(i).cr)).map(i=>[card(i).n+' #'+i.id+' ('+G.players[i.c].name+')',{cardId:i.id,objectId:i.objectId}]),...G.players.map(p=>[p.name,{seat:p.i}])];
 G.ruleReplay={answers:[],random:[],sig:'s'};G.ruleSeq=(G.ruleSeq||0)+1;G.prompts=[{t:'rulePick',seq:G.ruleSeq,h:HU,title:'Craw Wurm: 5 damage left',options:T.map(t=>t[0]),optionTargets:T.map(t=>t[1]),fallback:0}];render()})()`)"""
SPY="()=>{window.PICK=null;TT.E('H.rulePick=d=>{window.PICK=[+d.seq,+d.pick]}')}"
PICK="()=>{const p=window.PICK;window.PICK=null;const P=TT.G.prompts[0];return p&&p[0]===P.seq?P.optionTargets[p[1]]:p}"
FITS="()=>{const d=document.querySelector('.det'),D=d.getBoundingClientRect();return d.scrollHeight<=d.clientHeight+1&&[...d.querySelectorAll('.rps .b')].filter(e=>e.offsetWidth).every(e=>e.getBoundingClientRect().bottom<=D.bottom+1)}"
with sync_playwright() as p:
  b=p.chromium.launch()
  for w,h in((1920,945),(1366,650),(1440,900),(3440,1300),(390,844)):
    if ONLY and f'{w}x{h}' not in ONLY:continue
    mob=w<900;c=b.new_context(viewport={'width':w,'height':h},has_touch=mob,is_mobile=mob);pg=c.new_page();er=[]
    pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort());pg.on('pageerror',lambda e:er.append(str(e)[:300]))
    pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=30000);pg.add_style_tag(content='#toast{display:none!important}');pg.evaluate("()=>TT.E('busy=true')")
    # the whole way through the engine: Arc Lightning, 3 damage among up to three targets
    T=f'{w}x{h}: ';pg.evaluate(GAME,[0,2]);pg.evaluate("()=>TT.E(`(()=>{const p=G.players[0],id=TT.put('Arc Lightning','hand',0);p.pool={R:1,C:2};act('cast',{id,o:{}})})()`)")
    for _ in range(12):
      if pg.evaluate("TT.G.prompts[0]?.t==='rulePick'"):break
      if pg.locator('.act [data-a=ok]').count():pg.locator('.act [data-a=ok]').click()
      pg.wait_for_timeout(60)
    A(T+'the engine names its targets',pg.evaluate("TT.G.prompts[0]?.optionTargets?.length===TT.G.prompts[0]?.options.length&&TT.G.prompts[0].options.length>=8"),pg.evaluate("JSON.stringify(TT.G.prompts)")[:400])
    pg.locator('.foe[data-pl="1"] .c.ok').first.click();A(T+'then the amount, as buttons',pg.evaluate("TT.G.prompts[0]?.options.join()")=='1,2,3' and pg.locator('.game .c.ok,.rtg').count()==0,pg.evaluate("JSON.stringify(TT.G.prompts)")[:300])
    pg.locator('.rps [data-pick="0"]').click();A(T+'the next target, without the first one',pg.evaluate("TT.G.prompts[0]?.title.includes('2 damage left')")and pg.locator('.foe[data-pl="1"] .c.ok').count()==1,pg.evaluate("JSON.stringify(TT.G.prompts)")[:300])
    pg.locator('.foe[data-pl="1"] .hd').click();pg.locator('.rps [data-pick="1"]').click()
    A(T+'card and player get their share',pg.evaluate("[TT.G.players[1].life,TT.G.players[1].bf.filter(i=>i.dmg===1).length,TT.G.prompts.length,TT.G.fault||0].join()")=='38,1,0,0',pg.evaluate("[TT.G.players[1].life,TT.G.players[1].bf.map(i=>i.dmg),JSON.stringify(TT.G.prompts)].join()"))
    pg.evaluate(SPY)
    for hu in range(4):
      f=(hu+1)%4;T=f'{w}x{h} seat {hu}: ';pg.evaluate(GAME,[hu,10]);A(T+'nothing marked without a choice',pg.locator('.game .rtg').count()==0);pg.evaluate(ASK)
      A(T+'players are marked',pg.locator('.game .rtg').count()==4,pg.locator('.game .rtg').count());A(T+'lands are not',pg.locator('.game .c.ok[title^=Forest]').count()==0)
      A(T+'the list keeps only what is out of sight, nothing scrolls',pg.evaluate(FITS)and pg.locator('.rps .b:visible').count()<30,pg.locator('.rps .b:visible').count())
      r=pg.evaluate("""()=>{const P=TT.G.prompts[0],see=new Set([...document.querySelectorAll('.game .c.ok')].map(e=>+e.dataset.id)),B=[...document.querySelectorAll('.rps .b')];
        return P.optionTargets.filter((t,j)=>B[j].hidden&&t.cardId!=null&&!see.has(t.cardId)&&!TT.E('groups').call(null,TT.G.players.flatMap(p=>p.bf)).some(g=>see.has(g[0].id)&&g.some(i=>i.id===t.cardId))).length}""");A(T+'every hidden option is on the table',r==0,r)
      q=pg.locator(f'.foe[data-pl="{f}"] .c.ok');
      if mob and not q.first.is_visible():pg.locator(f'.tabs [data-pl="{f}"]').click();pg.wait_for_timeout(50)
      i=int(q.first.get_attribute('data-id'));q.first.click();A(T+'an opponent’s card',pg.evaluate(PICK)=={'cardId':i,'objectId':i+5000})
      q=pg.locator('.fld .c.ok').first;i=int(q.get_attribute('data-id'));q.click();A(T+'your card',pg.evaluate(PICK)=={'cardId':i,'objectId':i+5000})
      pg.locator(f'.foe[data-pl="{f}"] .hd').click();A(T+'an opponent',pg.evaluate(PICK)=={'seat':f});pg.locator('.game .st').click();A(T+'yourself',pg.evaluate(PICK)=={'seat':hu})
      q=pg.locator('.fld .c[title^=Forest]').first
      if q.count():q.click();A(T+'another card answers nothing',pg.evaluate(PICK) is None);pg.evaluate("()=>TT.E('U.sel=null;render()')")
      pg.locator('[data-a=rall]').click();A(T+'the whole list on request',pg.locator('.rps .b:visible').count()==44,pg.locator('.rps .b:visible').count())
      pg.locator('.rps .b').nth(3).click();A(T+'a button keeps the index of the engine',pg.evaluate("()=>window.PICK[1]")==3)
    # what no longer fits the prompt is not offered
    T=f'{w}x{h}: ';pg.evaluate(GAME,[0,3]);pg.evaluate(ASK);n=pg.locator('.game .c.ok').count()
    pg.evaluate("()=>TT.E(`(()=>{const P=G.prompts[0];G.prompts=[{...P,optionTargets:P.optionTargets.map((t,j)=>j===2?{...t,objectId:1}:t)}];render()})()`)")
    A(T+'a card that became a new object is only a button',pg.locator('.game .c.ok').count()==n-1 and pg.locator('.rps .b').nth(2).is_visible(),[n,pg.locator('.game .c.ok').count()])
    for x,js in(('without targets',"{...P,optionTargets:undefined}"),('two options for one card',"{...P,optionTargets:P.optionTargets.map(()=>P.optionTargets[0])}"),('the choice of someone else',"{t:'waiting',h:1}")):
      pg.evaluate(ASK);pg.evaluate("x=>TT.E(`(()=>{const P=G.prompts[0];G.prompts=[`+x+`];render()})()`)",js);A(T+x+': nothing marked',pg.locator('.game .c.ok,.game .rtg').count()==0)
    # a spell on the stack
    pg.evaluate("()=>TT.E(`(()=>{G.stack=[7001,7002].map((id,j)=>({id,p:1,c:{id:id+90,k:['Shock','Craw Wurm'][j],o:1,c:1},x:0,pay:{}}));G.prompts=[{t:'rulePick',seq:++G.ruleSeq,h:0,title:'Choose a spell',options:['Shock','Craw Wurm'],optionTargets:G.stack.map(x=>({cardId:x.c.id,objectId:null,stackId:x.id})),fallback:0}];render()})()`)")
    A(T+'spells keep their buttons',pg.locator('.rps .b:visible').count()==2)
    if not mob:pg.locator('.tsr[data-sid="7001"]').click();A(T+'the lower spell on the stack',pg.evaluate("()=>window.PICK[1]")==0)
    A(T+'no errors',not er,er[:3]);c.close()
  b.close()
print('ok',ok,'failed',bad);sys.exit(bad>0)
