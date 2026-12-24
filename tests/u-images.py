# Card pictures: direct links to normal printings, and for cards without one (Enthrall) Scryfall's old and new answers, request rate, 429,
# API down, saved links. Scryfall is faked, nothing leaves the computer.
import json,os,re,time
from playwright.sync_api import sync_playwright
PNG=bytes.fromhex('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360606060000000050001a5f645400000000049454e44ae426082')
OLD='small normal large'.split();NEW='thumb grid display jpeg'.split()
URL={'jpeg':'normal'} # Scryfall's `jpeg` link keeps the path /normal/
def uris(name,keys):
  i='abcdef01-'+re.sub(r'\W','',name).lower()
  return {k:f'https://cards.scryfall.io/{URL.get(k,k)}/front/a/b/{i}.{"webp" if k in("thumb","grid","display") else "jpg"}?1' for k in keys}
DIRECT=r'^https://cards\.scryfall\.io/grid/front/./.\/([0-9a-f-]{36})\.webp$'
bad=0
def check(n,ok,info=''):
  global bad
  if not ok:bad+=1
  print('ok  ' if ok else 'FAIL',n,info if not ok else '')
with sync_playwright() as p:
  b=p.chromium.launch()
  def run(keys,mode='ok',saved=None,wait=4000,deny=None):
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
          return r.fulfill(headers=h,json={'data':[{'name':n,'image_uris':uris(n,keys)} for n in N]})
        return r.fulfill(headers=h,json={'data':[{'name':'t','image_uris':uris('token',keys)}]})
      if 'cards.scryfall.io' in u:
        pics.append(u);return r.fulfill(status=404) if deny and deny in u else r.fulfill(content_type='image/png',body=PNG)
      r.abort()
    pg.route('**/*',route)
    if saved:pg.add_init_script('if(!localStorage["ctt.img3"])localStorage["ctt.img3"]='+json.dumps(json.dumps(saved)))
    # send times as the page sees them: under load the faked answers arrive here late
    pg.add_init_script('{const f=window.fetch;window.SENT=[];window.fetch=(...a)=>{if(String(a[0]).includes("api.scryfall.com"))SENT.push(performance.now()/1000);return f(...a)}}')
    if mode=='429':pg.clock.install()
    pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=20000)
    pg.evaluate("()=>{TT.neu();TT.L('Forest',2);TT.put('Sol Ring');TT.put('Enthrall');TT.put('Purphoros, God of the Forge');const T=TT.E('TOK.map((t,i)=>i).filter(i=>!UID.get(`T`+i))').slice(0,6);for(const t of [0,...T])TT.G.players[0].bf.push({id:TT.id++,t,o:0,c:0});TT.E('loadImg()');TT.go()}")
    if mode=='429':
      pg.wait_for_timeout(1500);calls.append(len(calls));pg.clock.fast_forward(28000);pg.wait_for_timeout(800);calls.append(len(calls)-1);pg.clock.fast_forward(4000)
    pg.wait_for_timeout(wait)
    img=pg.evaluate("()=>TT.E('IMG')");shown=pg.evaluate("()=>[...document.querySelectorAll('img[data-q]')].map(e=>[e.dataset.k,e.dataset.q,e.src,e.naturalWidth])")
    st=pg.evaluate("()=>TT.E('qst.sf')")
    sent=pg.evaluate('()=>SENT')
    cx.close();return dict(sent=sent,calls=calls,pics=pics,img=img,shown=shown,st=st,er=er)
  gaps=lambda r:[y-x for x,y in zip(r['sent'],r['sent'][1:])]
  for name,keys in(('old answer',OLD),('old and new fields',OLD+NEW),('answer after 2027-01-01',NEW)):
    r=run(keys);u=r['img'].get('Enthrall',{}).get('u','')
    check(name+': picture found',('/grid/' if 'grid' in keys else '/normal/') in u,u)
    check(name+': pictures on the table',all(any(s[0]==c and s[3] for s in r['shown']) for c in('Sol Ring','Enthrall')) and not r['er'],(r['shown'][:3],r['er']))
    check(name+': token picture',any('token' in v['u'] for k,v in r['img'].items() if k.startswith('T')))
    check(name+': cards and tokens with an id need no lookup',all(re.search(DIRECT,r['img'].get(k,{}).get('u','')) for k in('Sol Ring','Forest','T0')),r['img'])
    check(name+': at most two lookups per second',len(r['sent'])>2 and min(gaps(r))>=.5,gaps(r))
  r=run(NEW,mode='429')
  n=[c for c in r['calls'] if isinstance(c,int)]
  check('429: waits 30 seconds, then goes on',n==[1,1] and len(r['calls'])>4 and 'Enthrall' in r['img'] and r['st']!='aus',(n,len(r['calls']),r['st']))
  r=run(NEW,mode='down')
  check('API down: direct links still work',any(s[0]=='Sol Ring' and s[3] for s in r['shown']) and 'Enthrall' not in r['img'] and r['st']!='aus' and len(r['calls'])<9,(r['shown'][:3],len(r['calls']),r['st']))
  r=run(NEW,saved={'Sol Ring':{'u':'https://cards.scryfall.io/normal/front/0/0/special.jpg?1'},'Enthrall':{'u':'https://api.scryfall.com/cards/named?format=image&version=normal&exact=Enthrall'}})
  check('saved link to another printing replaced',bool(re.search(DIRECT,r['img']['Sol Ring']['u'])) and not any('special' in u for u in r['pics']),r['img'].get('Sol Ring'))
  check('saved API link dropped',not any('named?' in c[1] for c in r['calls']) and 'api.' not in r['img']['Enthrall']['u'],r['img'].get('Enthrall'))
  sol=re.search(DIRECT,r['img']['Sol Ring']['u'])[1]
  r=run(NEW,deny=sol)
  check('direct link gone: the API is asked',any(s[0]=='Sol Ring' and 'solring' in s[2] and s[3] for s in r['shown']) and r['st']!='aus',[s for s in r['shown'] if s[0]=='Sol Ring'])
  r=run(NEW,deny='cards.scryfall.io')
  check('picture host down: other sources take over',r['st']=='aus' and not r['er'],(r['st'],r['er']))
  b.close()
print('failed',bad);raise SystemExit(bad>0)
