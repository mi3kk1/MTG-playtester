# Card pictures: Scryfall's old and new answers, request rate, 429, API down, saved links. Scryfall is faked, nothing leaves the computer.
import json,os,re,time
from playwright.sync_api import sync_playwright
PNG=bytes.fromhex('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360606060000000050001a5f645400000000049454e44ae426082')
OLD='small normal large'.split();NEW='thumb grid display jpeg'.split()
URL={'jpeg':'normal'} # Scryfall's `jpeg` link keeps the path /normal/
def uris(name,keys):
  i='abcdef01-'+re.sub(r'\W','',name).lower()
  return {k:f'https://cards.scryfall.io/{URL.get(k,k)}/front/a/b/{i}.{"webp" if k in("thumb","grid","display") else "jpg"}?1' for k in keys}
bad=0
def check(n,ok,info=''):
  global bad
  if not ok:bad+=1
  print('ok  ' if ok else 'FAIL',n,info if not ok else '')
with sync_playwright() as p:
  b=p.chromium.launch()
  def run(keys,mode='ok',saved=None,wait=4000,deny=None,flavor=None):
    cx=b.new_context(viewport={'width':1920,'height':1080});pg=cx.new_page();calls=[];pics=[];er=[]
    pg.on('pageerror',lambda e:er.append(str(e)[:300]))
    def route(r):
      u=r.request.url
      if u.startswith('file:'):return r.continue_()
      if 'api.scryfall.com' in u:
        calls.append((time.monotonic(),u))
        if mode=='down':return r.abort()
        h={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}
        if r.request.method=='OPTIONS':calls.pop();return r.fulfill(status=204,headers=h)
        if mode=='429' and len(calls)==1:return r.fulfill(status=429,headers=h,body='{}')
        if '/collection' in u:
          N=[x['name'] for x in json.loads(r.request.post_data)['identifiers']]
          return r.fulfill(headers=h,json={'data':[{'name':n,'image_uris':uris(n,keys),**({'flavor_name':'X'} if n==flavor else {})} for n in N]})
        return r.fulfill(headers=h,json={'data':[{'name':'t','image_uris':uris('token',keys)}]})
      if 'cards.scryfall.io' in u:
        pics.append(u);return r.fulfill(status=404) if deny and deny in u else r.fulfill(content_type='image/png',body=PNG)
      r.abort()
    pg.route('**/*',route)
    if saved:pg.add_init_script('if(!localStorage["ctt.img3"])localStorage["ctt.img3"]='+json.dumps(json.dumps(saved)))
    if mode=='429':pg.clock.install()
    pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=20000)
    pg.evaluate("()=>{TT.neu();TT.L('Forest',2);TT.put('Sol Ring');TT.put('Purphoros, God of the Forge');for(let j=0;j<6;j++)TT.G.players[0].bf.push({id:TT.id++,t:j*7,o:0,c:0});TT.E('loadImg()');TT.go()}")
    if mode=='429':
      pg.wait_for_timeout(1500);calls.append(len(calls));pg.clock.fast_forward(28000);pg.wait_for_timeout(800);calls.append(len(calls)-1);pg.clock.fast_forward(4000)
    pg.wait_for_timeout(wait)
    img=pg.evaluate("()=>TT.E('IMG')");shown=pg.evaluate("()=>[...document.querySelectorAll('img[data-q]')].map(e=>[e.dataset.k,e.dataset.q,e.src,e.naturalWidth])")
    edi=pg.evaluate("()=>TT.E(\"idUrl(SFI,'Purphoros, God of the Forge')\")");st=pg.evaluate("()=>TT.E('qst.sf')")
    cx.close();return dict(calls=calls,pics=pics,img=img,shown=shown,edi=edi,st=st,er=er)
  gaps=lambda r:[y[0]-x[0] for x,y in zip(r['calls'],r['calls'][1:])]
  for name,keys in(('old answer',OLD),('old and new fields',OLD+NEW),('answer after 2027-01-01',NEW)):
    r=run(keys);u=r['img'].get('Sol Ring',{}).get('u','')
    check(name+': picture found',('/grid/' if 'grid' in keys else '/normal/') in u,u)
    check(name+': pictures on the table',any(s[0]=='Sol Ring' and s[3] for s in r['shown']) and not r['er'],(r['shown'][:3],r['er']))
    check(name+': token picture',any(k.startswith('T') for k in r['img']))
    check(name+': at most two lookups per second',len(r['calls'])>2 and min(gaps(r))>.45,gaps(r))
  r=run(NEW,mode='429')
  n=[c for c in r['calls'] if isinstance(c,int)]
  check('429: waits 30 seconds, then goes on',n==[1,1] and len(r['calls'])>4 and 'Sol Ring' in r['img'] and r['st']!='aus',(n,len(r['calls']),r['st']))
  r=run(NEW,mode='down')
  check('API down: direct links by card id',bool(re.search(r'cards\.scryfall\.io/grid/front/./.\/[0-9a-f-]{36}\.webp$',r['img'].get('Sol Ring',{}).get('u',''))) and r['st']!='aus',r['img'].get('Sol Ring'))
  r=run(NEW,saved={'Sol Ring':{'u':'https://cards.scryfall.io/normal/front/0/0/gone.jpg?1'},'Forest':{'u':'https://api.scryfall.com/cards/named?format=image&version=normal&exact=Forest'}},deny='gone')
  check('saved link gone: replaced by a direct link',any(s[0]=='Sol Ring' and '/grid/' in s[2] and s[3] for s in r['shown']),[s for s in r['shown'] if s[0]=='Sol Ring'])
  check('saved API link dropped',not any('named?' in c[1] for c in r['calls']) and 'api.' not in r['img']['Forest']['u'],r['img'].get('Forest'))
  r=run(NEW,flavor='Purphoros, God of the Forge')
  check('printing with another name replaced',r['img']['Purphoros, God of the Forge']['u']==r['edi'],r['img']['Purphoros, God of the Forge'])
  b.close()
print('failed',bad);raise SystemExit(bad>0)
