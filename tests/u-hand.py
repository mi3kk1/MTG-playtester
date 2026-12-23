# A look at another player's hand (request 75): the engine's prompt {t:'rulePick', privateHand:{seat, names}} on the table.
# Usage: cd src && python3 ../tests/u-hand.py   (after a build; SHOTS=folder also saves pictures)
import os
from playwright.sync_api import sync_playwright
ok=bad=0
def A(n,c,x=''):
  global ok,bad
  if c:ok+=1
  else:bad+=1;print('FAIL',n,x)
SHOTS=os.environ.get('SHOTS')
# four players, this browser in seat hu
GAME="""hu=>TT.E(`(()=>{const mk=['Ann','Ben','Cal','<i>Dee</i>'].map((n,j)=>({name:n,ai:j!==${hu},deck:parseDeck(preList(['shil','rith','hamza','iroas'][j]))}));
 newGame(mk,{lvl:0,stop:'smart',start:'me'});U=U0();undo=[];advance();HU=${hu};S.tempo='0';S.tmom=0;G.prompts=[];G.stack=[];G.tasks=[];G.tr=[];G.active=${hu};G.mine=${hu}+1;G.turns=G.round=1;
 for(const p of G.players){p.tr=[];p.bf=[];for(const k of ['Forest','Grizzly Bears','Serra Angel'])TT.put(k,'bf',p.i)}})()`)"""
# solo: the prompt as the engine leaves it, with its replay record
LOOK="""([seat,names,seq,opts])=>TT.E(`G.ruleReplay={answers:[],random:[],sig:'s'};G.ruleSeq=${seq};G.prompts=[{t:'rulePick',seq:${seq},h:HU,title:'Clairvoyance',options:${JSON.stringify(opts||['Continue'])},fallback:0,privateHand:{seat:${seat},names:${JSON.stringify(names)}}}];U.wait='prompt';render()`)"""
# online: a socket under our control instead of the server
SOCK="""()=>{window.SK=[];window.WebSocket=class{constructor(){this.readyState=1;this.out=[];SK.push(this)}send(x){this.out.push(JSON.parse(x))}close(){}};
 window.rx=m=>SK.at(-1).onmessage({data:JSON.stringify(m)});}"""
VIEW="""([seq,seat,looker,names])=>{const g=JSON.parse(JSON.stringify(TT.G));delete g.ruleReplay;g.net={ids:['a','b','c','d']};for(const p of g.players)p.ai=false;g.decisionId=7;
 g.prompts=looker===null?[]:looker===seat?[{t:'rulePick',seq:3,h:looker,title:'Peek',options:['Continue'],fallback:0,privateHand:{seat:(looker+1)%4,names}}]:[{t:'waiting',h:looker}];
 rx({t:'view',seq,seat,g})}"""
ROOM="()=>rx({t:'room',code:'ABCDEF',host:'a',playing:true,seats:['a','b','c','d'].map(id=>({id,name:id,online:true,ready:true})),ai:[],watch:[]})"
hands=lambda pg:pg.locator('.pvh').count()
with sync_playwright() as p:
  b=p.chromium.launch()
  for w,h in((1440,900),(1920,1080),(2560,1440),(3440,1440),(390,844)):
    pg=b.new_page(viewport={'width':w,'height':h});er=[];req=[]
    pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort());pg.on('pageerror',lambda e:er.append(str(e)[:300]));pg.on('request',lambda r:req.append(r.url))
    pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=30000);pg.add_style_tag(content='#toast{display:none!important}')
    T=f'{w}: '
    for hu in range(4):
      pg.evaluate(GAME,hu);s=(hu+3)%4;pg.evaluate(LOOK,[s,['Island','Island','<b>Zzqx</b>','Counterspell'],5+hu])
      A(T+f'seat {hu}: every name, duplicates and markup as text',pg.locator('.pvh li').all_inner_texts()==['Island','Island','<b>Zzqx</b>','Counterspell'],pg.locator('.pvh li').all_inner_texts())
      name=pg.evaluate("s=>TT.G.players[s].name",s);A(T+f'seat {hu}: whose hand',pg.inner_text('.pvh h3')==f'Hand of {name} 4 cards',pg.inner_text('.pvh h3'))
      B=pg.locator('.det [data-a=rulePick],.act [data-a=rulePick]');A(T+f'seat {hu}: one Continue button',B.count()==1 and B.inner_text()=='Continue' and B.is_enabled())
      if hu==0 and SHOTS:pg.screenshot(path=f'{SHOTS}/{w}x{h}.png')
      lg=pg.evaluate('TT.G.log.length');B.click();A(T+f'seat {hu}: gone after Continue',hands(pg)==0 and pg.evaluate("TT.G.prompts[0]?.t!=='rulePick'"))
      A(T+f'seat {hu}: nothing of it in the log',not pg.evaluate("TT.G.log.some(l=>/Zzqx|Counterspell/.test(l.s))"))
    A(T+'no lookup for the names',not any('Zzqx' in u or 'Counterspell' in u for u in req))
    pg.evaluate(GAME,0);pg.evaluate(LOOK,[1,[],20]);A(T+'empty hand',pg.inner_text('.pvh p')=='No cards in hand.' and pg.locator('.pvh li').count()==0)
    # the whole way through the engine: cast, choose an opponent, look, continue
    for who,n in(('O',3),('T',4)):
      pg.evaluate(GAME,0);pg.evaluate("w=>TT.E(`(()=>{const p=G.players[0],id=TT.put('Ponder','hand',0),d=card(where(id).c);d.un=0;d.fx=[parseFx('S:lookHand,${w}')];p.pool={U:1};G.players[2].hand=[];TT.put('Counterspell','hand',2);TT.put('Opt','hand',2);act('cast',{id,o:{}})})()`)",who)
      for _ in range(12):
        if pg.evaluate("TT.U.mode?.k==='tgt'"):break
        if pg.locator('.act [data-a=ok]').count():pg.locator('.act [data-a=ok]').click()
        pg.wait_for_timeout(60)
      A(T+f'{who}: the possible players',pg.locator('.det [data-a=tp]').count()==n,pg.locator('.det [data-a=tp]').all_inner_texts())
      pg.locator('.det [data-a=tp][data-p="2"]').click();A(T+f'{who}: the hand from the engine',pg.locator('.pvh li').all_inner_texts()==['Counterspell','Opt'],pg.locator('.pvh li').all_inner_texts())
      pg.locator('.act [data-a=rulePick]').click();A(T+f'{who}: finished',hands(pg)==0 and pg.evaluate("!TT.G.prompts.length&&!TT.G.stack.length&&!TT.G.players[0].tr.length&&!TT.G.fault&&!JSON.stringify(TT.G).includes('privateHand')"))
    # a stale answer changes nothing, the keyboard answers
    pg.evaluate(GAME,0);pg.evaluate(LOOK,[1,['Island'],20])
    pg.evaluate("()=>TT.E(`act('rulePick',{seq:19,pick:0})`)");A(T+'stale click rejected',hands(pg)==1)
    pg.evaluate("document.activeElement?.blur()");pg.keyboard.press('Enter');A(T+'Enter continues',hands(pg)==0)
    pg.evaluate(LOOK,[1,['Island'],21]);pg.focus('.mb');pg.keyboard.press('Space');A(T+'Space on the focused button continues',hands(pg)==0)
    # a new prompt replaces the hand; without privateHand nothing is shown; other options stay choices
    pg.evaluate(LOOK,[1,['Island'],22]);pg.evaluate("()=>TT.E(`G.prompts[0]={t:'rulePick',seq:23,h:HU,title:'Order',options:['A','B']};render()`)");A(T+'prompt change clears it',hands(pg)==0 and pg.locator('.det [data-a=rulePick]').count()==2)
    pg.evaluate(LOOK,[1,['Island'],24,['Yes','No']]);A(T+'a choice next to the hand',hands(pg)==1 and pg.locator('.det [data-a=rulePick]').count()==2)
    # a big hand stays readable
    big=[f'Asmoranomardicadaistinaculdacar {k}' for k in range(30)];pg.evaluate(LOOK,[1,big,25])
    A(T+'big hand: every card can be reached',pg.evaluate("()=>{const l=document.querySelector('.pvh li:last-child');l.scrollIntoView({block:'nearest'});const r=l.getBoundingClientRect(),d=document.querySelector('.det').getBoundingClientRect();return r.bottom<=d.bottom+1&&r.top>=d.top-1&&r.right<=d.right+1}"))
    A(T+'big hand: Continue on screen',pg.evaluate("()=>{const r=document.querySelector('.mb').getBoundingClientRect();return r.bottom<=innerHeight+1&&r.right<=innerWidth+1&&r.width>40}"))
    A(T+'nothing wider than the window',pg.evaluate('document.documentElement.scrollWidth')<=w)
    if SHOTS:pg.screenshot(path=f'{SHOTS}/{w}x{h}-big.png')
    # online
    pg.evaluate(GAME,0);pg.evaluate(SOCK);pg.evaluate("()=>TT.E('ON.pend=null;onConnect()')");pg.evaluate("()=>rx({t:'welcome',id:'a',token:'t'})");pg.evaluate(ROOM)
    sq=1
    for seat in range(4):
      for looker in range(4):
        pg.evaluate(VIEW,[sq,seat,looker,['Zzqx']]);pg.wait_for_function('s=>TT.E("NET.seq")===s',arg=sq);sq+=1
        mine=seat==looker;A(T+f'online seat {seat}, look by {looker}',hands(pg)==int(mine) and ('Zzqx' in pg.inner_text('body'))==mine and ('Waiting for' in pg.inner_text('body') or mine))
    pg.evaluate(VIEW,[sq,2,2,['Zzqx']]);pg.wait_for_selector('.pvh')
    pg.evaluate("()=>SK.at(-1).onclose({code:1006})");A(T+'connection lost: hand cleared',hands(pg)==0 and 'Zzqx' not in pg.evaluate('JSON.stringify(TT.G)'))
    pg.wait_for_function('SK.length===2',timeout=8000);pg.evaluate("()=>rx({t:'welcome',id:'x',token:'n'})");pg.evaluate("()=>rx({t:'welcome',id:'a',token:'t'})");pg.evaluate(ROOM)
    A(T+'reconnected, no view yet: still cleared',hands(pg)==0)
    pg.evaluate(VIEW,[sq,2,2,['Zzqx']]);pg.wait_for_selector('.pvh',timeout=5000);A(T+'the same view after reconnecting shows it again',hands(pg)==1)
    pg.locator('.act [data-a=rulePick]').dblclick();sent=[m for m in pg.evaluate('SK.at(-1).out') if m['t']=='act' and m['n']=='rulePick']
    A(T+'one answer, with its numbers',len(sent)==1 and sent[0]['a'].get('seq')==3 and sent[0]['a'].get('pick')==0 and sent[0]['a'].get('decisionId')==7,sent);A(T+'hidden while the answer is on its way',hands(pg)==0)
    A(T+'no script errors',not er,er[:3]);pg.close()
  b.close()
print('ok',ok,'failed',bad)
raise SystemExit(bad>0)
