# Scryfall ids per card (same order as in cards.txt), then per token → ids.bin. Run it in src/ after a build. Source: Scryfall's card
# list as published by github.com/JustJakeOne/mtg-card-index (branch data), saved as /tmp/ids/default_cards.jsonl.gz
import gzip,json,re,unicodedata,uuid
def norm(s):
  s=''.join(c for c in unicodedata.normalize('NFD',s) if not('̀'<=c<='ͯ')).lower();return re.sub(r'[^a-z0-9/]+',' ',re.sub("[’']",'',s)).strip()
BAD={'plst','mb1','mb2','cmb1','cmb2','fmb1','30a','wc97','wc98','wc99','wc00','wc01','wc02','wc03','wc04','ptc','cei','ced','sum','fbb','4bb','past','olep','ovnt','prm','td0','me1','me2','me3','me4','vma','tpr','pz1','pz2','oana','oarc'}
LAIR={'sld','slp','slu','slc','slz'}
# ids in use stay as they are, so pictures don't change without a reason
b=open('ids.bin','rb').read();OLD={str(uuid.UUID(bytes=b[k:k+16]))for k in range(0,len(b),16)}
NO={'double_faced_token','art_series','emblem','front_card'}
# printings that show another name than the card's: crossover cards ("Kefka Palazzo" for Purphoros) and other languages
def other(p):return p['lang']!='en' or any(f.get('flavor_name') or f.get('printed_name',f.get('name'))!=f.get('name') for f in[p,*p.get('card_faces',[])])
# Normal printings only. A card that has none keeps the one that is closest: first no other brand, then no Secret Lair,
# then no special frame or art (showcase, borderless, full art ...), then no promo.
def special(p):
  T=set(p.get('promo_types')or[]);t=p['set_type']
  return('universesbeyond'in T or p.get('security_stamp')=='triangle',p['set']in LAIR,
    p['border_color']not in('black','white','silver')or bool({'showcase','extendedart','etched','shatteredglass'}&set(p.get('frame_effects')or[]))
      or bool(p.get('full_art')or p.get('textless'))or'boosterfun'in T or t=='masterpiece',
    bool(p.get('promo'))or t in('promo','memorabilia','funny'))
def score(p):
  n=p['collector_number'];d=n.isdigit()
  return(p['image_status']in('missing','placeholder'),other(p),*special(p),p['id']not in OLD,p['digital'],p['set'] in BAD or len(p['set'])!=3,not d,int(n)>400 if d else 1,not p['prices'].get('usd'),int(n) if d else 9999)
KW={'F':'Flying','R':'Reach','T':'Trample','H':'Haste','V':'Vigilance','D':'Deathtouch','L':'Lifelink','1':'First strike','2':'Double strike','I':'Indestructible','X':'Hexproof','M':'Menace','d':'Defender'}
best={};tok={}
for l in gzip.open('/tmp/ids/default_cards.jsonl.gz','rt',encoding='utf8'):
  p=json.loads(l)
  if p['layout']in NO:continue
  if p['layout']=='token':tok.setdefault(norm(p['name']),[]).append(p);continue
  s=score(p);f=p['name'].split(' // ')
  for k in{norm(p['name']),norm(f[0])}:
    if k not in best or s<best[k][0]:best[k]=(s,p['id'])
# a token needs the same name, size and colors; the closest keywords and types win, then a normal printing
def token(l):
  n,col,t,pt,kw=(l.split('\t')+['']*5)[:5];R=[]
  for p in tok.get(norm(n),[]):
    if pt and(f"{p.get('power')}/{p.get('toughness')}"!=pt or set(p['colors'])!=set(col)):continue
    if not pt and p.get('power'):continue
    K=set(p.get('keywords')or[])&set(KW.values());R.append((len(K^{KW[c]for c in kw if c in KW}),len(set(t.split())^set(re.findall(r'[\w-]+',p['type_line']))-{'Token'}),*score(p),p['id']))
  return min(R)[-1]if R else None
C,T=open('cards.txt',encoding='utf8').read().split('\n===\n')
out=bytearray();miss=[];mt=[]
for l in C.split('\n'):
  if l[0]=='>':continue
  n=l.split('\t')[0];b=best.get(norm(n));out+=uuid.UUID(b[1]).bytes if b else bytes(16)
  if not b:miss.append(n)
cards=len(out)//16
for l in T.split('\n'):
  i=token(l)if l else None;out+=uuid.UUID(i).bytes if i else bytes(16)
  if not i:mt.append(l.split('\t')[0])
open('ids.bin','wb').write(out);print(cards,'cards, without id',len(miss),miss[:25]);print(len(T.split('\n')),'tokens, without id',len(mt),mt[:25])
