# Card ids per card (same order as in cards.txt) → ids.bin. Run it in src/ after a build. Source: Scryfall's card list as
# published by github.com/JustJakeOne/mtg-card-index (branch data), saved as /tmp/ids/default_cards.jsonl.gz
import gzip,json,re,unicodedata,uuid
def norm(s):
  s=''.join(c for c in unicodedata.normalize('NFD',s) if not('̀'<=c<='ͯ')).lower();return re.sub(r'[^a-z0-9/]+',' ',re.sub("[’']",'',s)).strip()
best={}
BAD={'sld','slp','plst','mb1','mb2','cmb1','cmb2','fmb1','30a','wc97','wc98','wc99','wc00','wc01','wc02','wc03','wc04','ptc','cei','ced','sum','fbb','4bb','past','olep','ovnt','prm','td0','me1','me2','me3','me4','vma','tpr','pz1','pz2','oana','oarc'}
# ids in use stay as they are, so pictures don't change without a reason
b=open('ids.bin','rb').read();OLD={str(uuid.UUID(bytes=b[k:k+16]))for k in range(0,len(b),16)}
NO={'token','double_faced_token','art_series','emblem'}
# printings that show another name than the card's: crossover cards ("Kefka Palazzo" for Purphoros) and other languages
def other(p):return p['lang']!='en' or any(f.get('flavor_name') for f in[p,*p.get('card_faces',[])])
def score(p):
  n=p['collector_number'];d=n.isdigit();return(other(p),p['id']not in OLD,p['digital'],p['set'] in BAD or len(p['set'])!=3,not d,int(n)>400 if d else 1,not p['prices'].get('usd'),int(n) if d else 9999)
for l in gzip.open('/tmp/ids/default_cards.jsonl.gz','rt',encoding='utf8'):
  p=json.loads(l)
  if p['layout']in NO:continue
  s=score(p);f=p['name'].split(' // ')
  for k in{norm(p['name']),norm(f[0])}:
    if k not in best or s<best[k][0]:best[k]=(s,p['id'])
out=bytearray();miss=[]
for l in open('cards.txt',encoding='utf8').read().split('\n===\n')[0].split('\n'):
  if l[0]=='>':continue
  n=l.split('\t')[0];b=best.get(norm(n));out+=uuid.UUID(b[1]).bytes if b else bytes(16)
  if not b:miss.append(n)
open('ids.bin','wb').write(out);print(len(out)//16,'cards, without id',len(miss),miss[:25])
