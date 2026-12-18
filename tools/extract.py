import os,re,gzip,json
R=os.environ.get('FORGE','/tmp/forge')+'/forge-gui/res/'
KW={'Flying':'F','Reach':'R','Trample':'T','Haste':'H','Vigilance':'V','Deathtouch':'D','Lifelink':'L','First Strike':'1','Double Strike':'2','Indestructible':'I','Hexproof':'X','Shroud':'X','Menace':'M','Flash':'f','Defender':'d','Ward':'W','Undying':'u','Persist':'p','Landwalk':'s','Myriad':'&','Fear':'i','Intimidate':'i'}
KWl={k.lower():v for k,v in KW.items()}
COL={'white':'W','blue':'U','black':'B','red':'R','green':'G'}
def kws(s):
  o=''
  for k in re.split(r' & |,',s):
    k=k.strip().lower().split(':')[0]
    if k in KWl and KWl[k] not in o:o+=KWl[k]
  return o
toks={};tokidx=[]
def tok(name):
  name=name.split(',')[0].strip()
  if name in toks:return toks[name]
  try:t=open(R+'tokenscripts/'+name+'.txt',encoding='utf8').read()
  except OSError:return None
  f=dict(l.split(':',1) for l in t.split('\n') if ':' in l and not l.startswith(('A:','K:','S:','T:','SVar')))
  k=''.join(kws(l[2:]) for l in t.split('\n') if l.startswith('K:'))
  c=''.join(COL.get(x.strip(),'') for x in f.get('Colors','').split(','))
  m='WUBRGC'[:5]+':1:s' if 'AB$ Mana' in t and 'Sac<1' in t and 'Any' in t else ('C:1:s' if 'AB$ Mana' in t and 'Sac<1' in t else '')
  toks[name]=len(tokidx)
  tokidx.append('\t'.join([f['Name'].replace(' Token',''),c,f.get('Types',''),f.get('PT',''),k,m]))
  return toks[name]
def prm(s):
  d={}
  for p in s.split(' | '):
    p=p.strip()
    if '$' in p:
      a,b=p.split('$',1);d[a.strip()]=b.strip()
  return d
def num(v,sv,dflt='1',d=0):
  if v is None:return dflt
  v=v.strip().lstrip('+');v=v.lstrip('-')
  if v.isdigit():return v
  e=sv.get(v,v)
  if e!=v and re.match(r'[A-Z]$',e) and d<3:return num(e,sv,dflt,d+1)
  suf=''
  m=re.match(r'(.*)/(Plus|Times|Twice|Minus|HalfUp|HalfDown|Thrice)\.?(\d+)?$',e)
  if m:e=m[1];suf={'Plus':'+'+(m[3] or '1'),'Times':'*'+(m[3] or '1'),'Twice':'*2','Thrice':'*3','Minus':'+-'+(m[3] or '1'),'HalfUp':'*0.5','HalfDown':'*0.5'}[m[2]]
  m=re.match(r'Number\$(\d+)$',e)
  if m:return m[1]
  c=None
  if (m:=re.match(r'Count\$Devotion\.(\w+)$',e)):c='v'+COL.get(m[1].lower(),'?')
  elif (m:=re.match(r'Count\$Valid ([^$]+)\$GreatestCardManaCost$',e)) and vf(m[1]) is not None:c='h'+vf(m[1])
  elif (m:=re.match(r'Count\$Valid(Graveyard)? (.+)$',e)):
    f=vf(m[2])
    if f is not None:c=('g' if m[1] else 'n' if 'YouCtrl' in m[2] else 'a')+f
  elif e.startswith('Count$xPaid') or e=='X' :c='x'
  elif re.match(r'TriggerCount\$(LifeAmount|DamageAmount|Amount)',e):c='@'
  elif re.match(r'(TriggeredCard(LKICopy)?|TriggeredSpellAbility|Sacrificed|Triggered\w*)\$Card(Power|Toughness|ManaCost)',e):
    c=('s' if e.startswith('Sacr') else 't')+{'P':'p','T':'t','M':'m'}[re.search(r'\$Card(\w)',e)[1]]
  elif e in('Count$CardPower','Count$CardNumPower'):c='op'
  elif e=='Count$CardCounters.P1P1':c='c1'
  elif re.match(r'Count\$CardCounters\.(ALL|Any)$',e):c='cs'
  elif re.match(r'Count\$CardCounters\.(?!LOYAL|M1M1|STUN|TIME|SHIELD|FINAL)\w+$',e):c='qc'
  elif re.match(r'TriggeredCard(LKICopy)?\$CardCounters\.(P1P1|ALL)',e):c='tc'
  elif e=='Count$YourCountersExperience':c='pex'
  elif e=='Count$YourCountersEnergy':c='pen'
  elif e.startswith('Count$ThisTurnEntered_Graveyard_from_Battlefield_Creature'):c='dn'
  elif e.startswith('Count$ValidHand Card.YouOwn') or e.startswith('Count$InYourHand'):c='hn'
  return c+suf if c else '?'
CTY=set('White Blue Black Red Green Colorless nonWhite nonBlue nonBlack nonRed nonGreen nonCreature nonLand nonArtifact nonHuman nonZombie Legendary'.split())
def vf(v):
  out=[]
  for part in v.split(','):
    mods=[]
    for x in re.split(r'[.+]',part):
      if x in('Card','Permanent','YouCtrl','YouOwn','Other','StrictlyOther','OppCtrl','OppOwn','YouDontCtrl','inZoneBattlefield','Spell',''):continue
      if x in('nonToken','!token'):x='nontoken'
      m=re.match(r'cmcGE(\d+)$',x)
      if m:x='mv'+m[1]
      m=re.match(r'powerGE(\d+)$',x)
      if m:x='pw'+m[1]
      if x=='ChosenType':x='@'
      if x in('counters_GE1_P1P1',):x='p1c'
      if x in('counters_GE1_M1M1',):x='m1c'
      if x in('HasCounters','counters_GE1_ANY'):x='ctr'
      if x in('modified','Modified'):x='mod'
      if x=='withFlying':x='fly'
      if x=='withoutFlying':x='nofly'
      if not re.match(r'(non)?[A-Z][a-z]+$|nontoken$|token$|p1c$|m1c$|ctr$|mod$|fly$|nofly$|mv\d|pw\d|@$',x) or x in('Targeted','Remembered','Self','Attacking','Blocking','Historic','Modified','Chosen','Equipped','Enchanted'):return None
      mods.append(x)
    out.append('.'.join(mods))
  return '/'.join(dict.fromkeys(out)) if '' not in out else ''
def types(v):
  o='';own=False;opp=False;excl=''
  for part in v.split(','):
    base,_,mods=part.partition('.')
    t={'Creature':'c','Artifact':'a','Enchantment':'e','Planeswalker':'p','Land':'l','Permanent':'caepl','Card':'caepl','Any':'cpf','Player':'f','Opponent':'f','Battle':''}.get(base)
    if t is None:
      if base in('Forest','Island','Swamp','Plains','Mountain'):t='l'
      else:t='c' if base[:1].isupper() else ''
    ml=mods.lower()
    if 'nonland' in ml:t=t.replace('l','')
    if 'noncreature' in ml:t=t.replace('c','')
    if 'youctrl' in ml and 'dont' not in ml:own=True
    if 'dontctrl' in ml or 'oppctrl' in ml:opp=True
    for c,k in COL.items():
      if 'non'+c in ml:excl+=k
    for x in t:
      if x not in o:o+=x
  return o,own,opp,excl
def who(d):
  x=d.get('Defined','');v=d.get('ValidTgts','')
  if 'Opponent' in x or x=='Player.Other' :return 'O'
  if x in('Player','Each'):return 'A'
  if x in('TriggeredPlayer','TriggeredActivator'):return 'P'
  if re.search(r'(Attacker|Blocker|Card|NewCardLKICopy|CardLKICopy|Attached\w*|Enchanted\w*|Equipped\w*)Controller$',x) and 'Targeted' not in x:return 'X'
  if 'Player' in v or 'Opponent' in v or v=='Any':return 'T'
  if x in('You','') and not v:return 'Y'
  if 'Targeted' in x or 'TriggeredTarget' in x:return 'T'
  if 'Defending' in x:return 'F'
  return '-'
def eff(line,sv,depth=0,seen=None):
  seen=seen or set();out=[]
  d=prm(line)
  api=d.get('SP') or d.get('AB') or d.get('DB')
  if not api or depth>6:return out
  vt=d.get('ValidTgts','')
  def add(*a):out.append(','.join(a))
  if api=='Charm':
    for c in d.get('Choices','').split(','):
      c=c.strip()
      if c in sv and c not in seen:
        out+=['!'+x.lstrip('!') for x in eff(sv[c],sv,depth+1,seen|{c})]
    return out
  if api=='Counter' and d.get('TargetType','Spell').find('Spell')>=0:
    v=vt
    k='A' if v in('Card','') else 'n' if 'nonCreature' in v else 'c' if v.startswith('Creature') and ',' not in v else 'i' if 'Instant' in v else 's'
    uc=d.get('UnlessCost');add('C',k,num(uc,sv) if uc else '')
  elif api=='Destroy' and vt:
    t,own,opp,ex=types(vt)
    if not own and t:add('K',t,'d',num(d.get('TargetMax'),sv),ex,vf(vt) or '')
  elif api=='DestroyAll' or (api=='ChangeZoneAll' and d.get('Origin')=='Battlefield'):
    v=d.get('ValidCards') or d.get('ChangeType') or 'Permanent'
    t,own,opp,ex=types(v)
    m='d' if api=='DestroyAll' else {'Exile':'x','Hand':'h','Library':'s'}.get(d.get('Destination'),'x')
    if t and not own:add('W',t,m,'O' if opp else 'A',vf(v) or '')
  elif api=='SacrificeAll':
    t,own,opp,ex=types(d.get('ValidCards','Permanent'))
    if t and not own:add('W',t,'q','O' if opp else 'A')
  elif api=='ChangeZone':
    o,de=d.get('Origin',''),d.get('Destination','');n=num(d.get('ChangeNum') or d.get('TargetMax'),sv)
    if o=='Hand' and de=='Battlefield' and d.get('ChangeType') and vf(d['ChangeType']) is not None:add('pa',n,vf(d['ChangeType']),'t' if d.get('Tapped') else '')
    elif o=='Battlefield' and vt:
      t,own,opp,ex=types(vt)
      if not own and t and de in('Exile','Hand','Library'):add('K',t,{'Exile':'x','Hand':'h','Library':'s'}[de],n,ex,vf(vt) or '')
      elif own and t and de=='Hand' and t=='l':add('k','1')
    elif o=='Library':
      ct=d.get('ChangeType','')
      land=re.search(r'Land|Forest|Island|Swamp|Plains|Mountain|Basic',ct)
      if de=='Battlefield' and land:add('R',n,'b')
      elif de=='Hand' and land:add('R',n,'h')
      elif de in('Hand','Library') and not d.get('Defined') and ct and not (de=='Library' and land):add('U')
      elif de=='Battlefield' and ct:add('U','b')
      elif de=='Graveyard' and ct:add('U','g',n)
    elif 'Graveyard' in o:
      if de=='Battlefield' and not 'Self' in d.get('Defined','') and (vt or d.get('ChangeType')):add('J',n,'Y' if 'You' in (vt+d.get('ChangeType','')+d.get('TargetsWithDefinedController','')) or 'Triggered' in d.get('TargetsWithDefinedController','') else 'A',(vf(vt or d.get('ChangeType','')) or ''))
      elif de=='Exile' and vt:add('G','1')
      elif de in('Hand','Library') and 'Self' not in d.get('Defined','') and 'Triggered' not in d.get('Defined','') and (vt or d.get('ChangeType')):
        f=vf(vt or d['ChangeType'])
        if f is not None:add('h',n,f,'t' if de=='Library' else 'h')
      elif de=='Hand' and re.search('Triggered.*Card|Self',d.get('Defined','')):add('i')
  elif api=='ChangeZoneAll':
    o,de=d.get('Origin',''),d.get('Destination','')
    if 'Graveyard' in o and de=='Exile':add('G','P' if vt else 'A')
    elif o=='Graveyard' and de=='Battlefield':add('J','9','Y')
  elif api=='Draw':
    w=who(d)
    if w!='-':add('D',num(d.get('NumCards'),sv),w)
  elif api=='Dig' and d.get('DestinationZone','Hand')=='Hand' and d.get('ChangeNum','1')!='0':add('D',num(d.get('ChangeNum'),sv) if d.get('ChangeNum')!='All' else '2','Y')
  elif api=='TwoPiles':add('D','3','Y')
  elif api=='Investigate':
    k=tok('c_a_clue_draw')
    if k is not None:add('O',num(d.get('Num'),sv),str(k),'Y')
  elif api=='Discard':
    w=who(d)
    if w!='-':add('Q','9' if d.get('Mode')=='Hand' else num(d.get('NumCards'),sv),w)
  elif api=='Token':
    k=tok(d.get('TokenScript',''));ow=d.get('TokenOwner','You')
    if k is not None:add('O',num(d.get('TokenAmount'),sv),str(k),'Y' if ow=='You' else 'C')
  elif api in('DealDamage','EachDamage'):
    n=num(d.get('NumDmg'),sv)
    if vt:
      t,own,opp,ex=types(vt)
      if t=='f':add('L',n,'T')
      elif t and not own:add('K',t,'#'+n,'1',ex)
    else:
      w=who(d)
      if w in'OATPXF':add('L',n,w)
  elif api=='DamageAll':
    n=num(d.get('NumDmg'),sv);v=d.get('ValidCards','')
    if v:
      t,own,opp,ex=types(v)
      if t and not own:add('W',t,'#'+n,'O' if opp else 'A',vf(v) or '')
    vp=d.get('ValidPlayers','')
    if vp:add('L',n,'O' if 'Opp' in vp or 'Other' in vp else 'A')
  elif api=='LoseLife':
    w=who(d)
    if w!='-':add('L',num(d.get('LifeAmount'),sv),w)
  elif api=='GainLife':
    if who(d)=='Y':add('H',num(d.get('LifeAmount'),sv) if d.get('LifeAmount')!='AFLifeLost' else 'a')
  elif api=='Sacrifice':
    t=types(d.get('SacValid','Permanent'))[0];w=who(d)
    if w in'OATPXF' and t:add('E',t,num(d.get('Amount'),sv),w,vf(d.get('SacValid','')) or '')
  elif api=='Pump' and vt and d.get('NumDef','').startswith('-'):
    t,own,opp,ex=types(vt)
    if not own:add('K','c','-'+num(d['NumDef'],sv),'1',ex)
  elif api=='PumpAll':
    v=d.get('ValidCards','');nd=d.get('NumDef','0')
    t,own,opp,ex=types(v)
    if nd.startswith('-') and not own:add('W','c','-'+num(nd,sv),'O' if opp else 'A',vf(v) or '')
    elif own:add('B',num(d.get('NumAtt'),sv,'0'),num(d.get('NumDef'),sv,'0'),kws(d.get('KW','')))
  elif api=='GainControl' and vt:
    t,own,opp,ex=types(vt)
    if t and not own:add('S',t)
  elif api=='Mana' and not 'AB' in d:
    add('M',re.sub(r'[^WUBRGC]','',d.get('Produced','C').replace('Combo','').replace('Any','WUBRG').replace('ColorIdentity','WUBRG').replace('Chosen','WUBRG')) or 'C',num(d.get('Amount'),sv) if d.get('Amount') else str(len(d.get('Produced','C').split())))
  elif api=='Mill':
    w=who(d)
    if w!='-':add('I',num(d.get('NumCards'),sv),w)
  elif api=='Surveil':add('v',num(d.get('Amount'),sv))
  elif api=='Scry':add('w',num(d.get('ScryNum'),sv))
  elif api=='BecomeMonarch':add('m')
  elif api=='Connive':add('D','1','Y');add('Q','1','Y')
  elif api=='Tap' and vt and 'YouCtrl' not in vt:add('t',types(vt)[0] or 'c')
  elif api=='UntapAll' and 'YouCtrl' in d.get('ValidCards',''):add('n',vf(d['ValidCards']) or '')
  elif api=='Pump' and not vt and d.get('Defined','Self')=='Self' and ('NumAtt' in d or 'KW' in d):add('b',num(d.get('NumAtt'),sv,'0'),num(d.get('NumDef'),sv,'0'),kws(d.get('KW','')))
  elif api=='Pump' and vt and not d.get('NumDef','').startswith('-') and not types(vt)[2]:add('p',num(d.get('NumAtt'),sv,'0'),num(d.get('NumDef'),sv,'0'),kws(d.get('KW','')))
  elif api=='Amass':
    k=tok('b_0_0_zombie_army')
    if k is not None:add('O','1',str(k),'Y')
  elif api=='AddTurn':add('Z')
  elif api=='Fog':add('V')
  elif api=='Fight':
    own='S' if re.search('Self|TriggeredCard|TriggeredTarget|TriggeredAttacker',d.get('Defined','')) else 'C'
    add('F',own)
  elif api=='Discover':add('dc',num(d.get('Num'),sv))
  elif api=='DigUntil' and d.get('FoundDestination') in('Battlefield','Hand') and d.get('Defined','You')=='You' and d.get('Amount','1').isdigit():
    f=vf(d.get('Valid','Card'))
    if f:add('du',f,'b' if d['FoundDestination']=='Battlefield' else 'h')
  elif api=='CopyPermanent':
    e='s' if d.get('AtEOT')=='Sacrifice' else 'x' if d.get('AtEOT') else ''
    k=kws(d.get('PumpKeywords','')+' & '+d.get('AddKeywords',''));q=(d['SetPower']+'/'+d['SetToughness']) if d.get('SetPower','').isdigit() and d.get('SetToughness','').isdigit() else ''
    cr='1' if 'Creature' in d.get('AddTypes','') else ''
    if d.get('Populate'):add('cp','T','Creature.token',e,k,q,cr)
    elif vt and 'YouCtrl' in vt and vf(vt) is not None:add('cp','T',vf(vt),e,k,q,cr)
    elif vt and vf(vt) is not None and 'YouDontCtrl' not in vt:add('cp','A',vf(vt),e,k,q,cr)
    elif d.get('Defined')=='Self':add('cp','S','',e,k,q,cr)
  elif api=='Untap' and vt and 'Dont' not in vt and 'Opp' not in vt:add('ut',vf(vt) or '')
  elif api=='EndTurn':add('et')

  elif api in('PutCounter','PutCounterAll') and 'P1P1' in d.get('CounterType',''):
    if api=='PutCounterAll' and 'YouCtrl' in d.get('ValidCards',''):add('P',num(d.get('CounterNum'),sv),'A')
    elif d.get('Defined','').startswith('TriggeredTarget'):add('P',num(d.get('CounterNum'),sv),'J')
    elif d.get('Defined','Self')=='Self' and not vt:add('P',num(d.get('CounterNum'),sv),'S')
    elif vt:add('P',num(d.get('CounterNum'),sv),'T')
  for k in('SubAbility','RepeatSubAbility','Execute'):
    if k=='Execute' and api!='ImmediateTrigger':continue
    s=d.get(k)
    if s and s in sv and s not in seen:out+=eff(sv[s],sv,depth+1,seen|{s})
  return out
def acost(c):
  m=[];fl='';l='';ex=[]
  for p in re.findall(r'\w+<[^>]*>|\S+',c.strip()):
    if p=='T':fl+='T'
    elif p.startswith('PayLife<'):fl+='p'+re.search(r'<(\w+)',p)[1]
    elif p.startswith('AddCounter') and 'LOYALTY' in p:l='+'+re.search(r'<(\w+)',p)[1]
    elif p.startswith('SubCounter') and 'LOYALTY' in p:l='-'+re.search(r'<(\w+)',p)[1]
    elif p.startswith('Sac<1/CARDNAME'):fl+='s'
    elif (q:=re.match(r'Sac<(\d+)/([^/>]+)',p)) and vf(q[2]) is not None:ex.append('S!'+(vf(q[2]) or 'Permanent')+'!'+q[1]+('!o' if 'Other' in q[2] else ''))
    elif (q:=re.match(r'Discard<(\d+)/([^/>]+)',p)) and q[2] in('Card','Land','Creature'):ex.append('D!'+q[1])
    elif '<' in p or p in('Q','Untap'):fl+='x'
    else:m.append(sym(p))
  return 'L'+l if l else 'a'+''.join(m)+'|'+fl+''.join('&'+x for x in ex)
def sym(p):
  if p.isdigit() or p in'WUBRGCXS':return p if len(p)==1 else '('+p+')'
  return '('+p+')'
def cost(s):
  return '' if s=='no cost' else ''.join(sym(p) for p in s.split())
def face(t):
  f={};A=[];T=[];S=[];Rr=[];K=[];sv={}
  for l in t.split('\n'):
    if ':' not in l:continue
    a,b=l.split(':',1)
    if a=='A':A.append(b)
    elif a=='T':T.append(b)
    elif a=='S':S.append(b)
    elif a=='R':Rr.append(b)
    elif a=='K':K.append(b)
    elif a=='SVar':
      k,_,v=b.partition(':');sv[k]=v
    else:f.setdefault(a,b)
  E=[];mc='';ma='0';mf='';kw=''
  typ=f.get('Types','')
  def ma_add(c,n,fl):
    nonlocal mc,ma,mf
    mc+=''.join(x for x in c if x not in mc)
    if not n.isdigit() or (ma.isdigit() and int(n)>int(ma)):ma=n
    if fl and not mf:mf=fl
  for a in A:
    d=prm(a)
    if 'SP' in d:E+=['S:'+x for x in eff(a,sv)]
    elif 'AB' in d:
      if d.get('ActivationZone') and 'Battlefield' not in d['ActivationZone']:continue
      c=acost(d.get('Cost',''))
      if d['AB']=='Mana' and c[0]=='a':
        mana,fl=c[1:].split('|')
        if '&S!' in fl and 'x' not in fl:
          E+=[c+':'+x for x in eff('DB$ Mana | Produced$ %s'%d.get('Produced','C')+(' | Amount$ '+d['Amount'] if d.get('Amount') else ''),sv)];continue
        if 'x' in fl:continue
        p=d.get('Produced','C');q=p.replace('Combo','').replace('Chosen','WUBRG').replace('Any','WUBRG').replace('ColorIdentity','WUBRG')
        cs=''.join(dict.fromkeys(re.sub('[^WUBRGC]','',q))) or 'WUBRG'
        n=num(d.get('Amount'),sv) if d.get('Amount') else ('1' if 'Combo' in p or 'Any' in p or 'Chosen' in p else str(len(p.split())))
        if mana and n.isdigit():
          pay=sum(int(x) if x.isdigit() else 1 for x in re.findall(r'\([^)]*\)|.',mana))
          n=str(max(0,int(n)-pay))
          if n=='0':continue
        elif mana:n+='-'+str(sum(int(x) if x.isdigit() else 1 for x in re.findall(r'\([^)]*\)|.',mana)))
        if 'T' not in fl and 's' not in fl:continue
        ma_add(cs,n,('s' if 's' in fl else '')+('p' if 'p' in fl else ''))
      elif d['AB']=='ManaReflected' and 'T' in c.split('|')[1]:ma_add('WUBRG','1','')
      else:E+=[c+':'+x for x in eff(a,sv)]
  for a,b in(('Plains','W'),('Island','U'),('Swamp','B'),('Mountain','R'),('Forest','G')):
    if 'Land' in typ and a in typ.split():ma_add(b,'1','')
  for k in K:
    h=k.split(':')[0];kp=k.split(':')
    if h=='Equip' and len(kp)==2:E.append('q'+acost(kp[1])[1:]+':at')
    elif h=='Enchant' and 'Player' in k or h=='Enchant' and 'Opponent' in k:E.append('N:K,P')
    elif h=='Enchant' and re.match('Land|Forest|Island|Swamp|Mountain|Plains',kp[1]):E.append('N:K,'+('L' if 'Curse' in sv.get('AttachAILogic','') else 'l'))
    elif h=='Enchant':E.append('N:K,'+('-' if 'AttachAILogic' in sv and 'Curse' in sv['AttachAILogic'] else '+'))
    elif h=='Cycling' and len(kp)>1:E.append('y'+acost(kp[1])[1:]+':D,1,Y')
    elif h=='TypeCycling' and len(kp)>2:E.append('y'+acost(kp[2])[1:]+(':R,1,h' if re.search('Basic|Plains|Island|Swamp|Mountain|Forest|Land',kp[1]) else ':U'))
    elif h in('Flashback','Unearth','Embalm','Eternalize','Escape','Disturb') and len(kp)>1:E.append('N:f,'+h[:2]+','+acost(kp[1])[1:])
    elif h=='Delve':kw+='v'
    elif h=='Improvise':kw+='%'
    elif h=='Convoke':kw+='$'
    elif h=='Affinity' and len(kp)>1:E.append('N:r,n'+kp[1])
    elif h=='Crew' and len(kp)>1:E.append('a|:cw,'+kp[1])
    elif h=='Evolve':E.append('n=Creature?evo:P,1,S')
    elif h=='Extort':E+=['c=~(WB)|:L,1,O','c=~(WB)|:H,fo']
    elif h=='Prowess':E.append('c=nonCreature:b,1,1,')
    elif h=='Fabricate':E.append('e:O,%s,%s,Y'%(kp[1],tok('c_1_1_a_servo')))
    elif h=='Annihilator':E.append('k:E,caepl,%s,F'%kp[1])
    elif h=='Chapter':
      for j,x in enumerate(kp[2].split(',')):
        q=eff(sv.get(x,''),sv);E+=['C%d:%s'%(j+1,y) for y in q] or ['C%d:?'%(j+1)]
    elif h=='etbCounter' and len(kp)>2 and kp[1]=='P1P1':E.append('N:e,'+num(kp[2],sv))
    elif h=='Unblockable':kw+='0'
    if h.lower() in KWl and KWl[h.lower()] not in kw and not(h=='Landwalk' and 'Swamp' not in k):kw+=KWl[h.lower()]
    if h=='Overload':
      for e in list(E):
        if e.startswith('S:K,'):
          p=e[4:].split(',');E.append('o'+cost(k.split(':',1)[1])+':W,'+p[0].replace('f','')+','+p[1]+',O')
    if h=='CARDNAME can\'t be countered.':kw+='U'
    if h=='etbCounter' and 'P1P1' in k:
      pass
  for s in S:
    d=prm(s);m=d.get('Mode');af=d.get('Affected','')+d.get('AffectedDefined','')+d.get('ValidCard','')+d.get('ValidAttacker','')
    if re.search(r'Equipped|Enchanted|AttachedBy',af) and 'Player' not in af and not d.get('CheckSVar') and 'IsPresent' not in d:
      if m=='Continuous':
        def sg(k):
          v=d.get(k,'0');n=num(v,sv,'0');return ('-' if v.startswith('-') else '')+n
        E.append('N:A,%s,%s,%s,'%(sg('AddPower'),sg('AddToughness'),kws(d.get('AddKeyword',''))))
        for t2 in d.get('AddTrigger','').split(' & '):
          q=prm(sv.get(t2,''))
          if q.get('Mode')=='Phase' and q.get('Phase') in('Upkeep','End of Turn') and q.get('Execute') in sv:E+=[('xu' if q['Phase']=='Upkeep' else 'xz')+':'+y.replace(',Y',',X') for y in eff(sv[q['Execute']],sv)]
      elif m=='CantBlockBy' and 'ValidBlocker' not in d and 'Attacker' in ''.join(d):E.append('N:A,0,0,0,')
      elif m and ('CantAttack' in m or 'CantBlock' in m):E.append('N:A,0,0,,'+('a' if 'CantAttack' in m and 'CantAttackUnless' not in m or 'CantAttackUnless' in m else '')+('b' if 'CantBlock' in m else ''))
      continue
    if m=='Continuous' and (d.get('AffectedDefined')=='Self' or d.get('Affected')=='Card.Self') and ('AddPower' in d or 'AddToughness' in d) and 'AffectedZone' not in d and not any(k in d for k in('CheckSVar','Condition','IsPresent')):
      a1,b1=num(d.get('AddPower'),sv,'0'),num(d.get('AddToughness'),sv,'0')
      if '?' not in(a1,b1):E.append('N:B,%s,%s,%s'%(a1,b1,kws(d.get('AddKeyword',''))));continue
    if m and re.match('CantBlock$|CantAttack,CantBlock|CantBlock,',m) and d.get('ValidCard')=='Card.Self' and len(d)<=4:kw+='j'
    if m=='CantBlockBy' and d.get('ValidAttacker') in('Creature.Self','Card.Self') and 'ValidBlocker' not in d:kw+='0'
    if m=='Continuous' and d.get('Affected') in('Land','Land.YouCtrl') and re.match('Plains|Island|Swamp|Mountain|Forest',d.get('AddType','')):E.append('N:l,%s,%s'%(d['AddType'].split(' ')[0],'A' if d['Affected']=='Land' else 'Y'))
    if m=='Continuous' and d.get('Affected')=='You' and d.get('SetMaxHandSize')=='Unlimited':E.append('N:M')
    if m=='Continuous' and re.match(r'[A-Z]\w+',d.get('Affected','')) and ('AddPower' in d or 'AddKeyword' in d) and not d.get('Condition') and not d.get('CheckSVar') and d.get('AffectedZone','Battlefield')=='Battlefield' and not re.match(r'Card|Land|Player|You|Opp|Spell|Equipment|Aura|Instant',d['Affected']) and not re.search(r'OppCtrl|DontCtrl|\.Self',d['Affected']):
      g=vf(d['Affected'])
      if g is not None and ('YouCtrl' in d['Affected'] or g not in('','Creature')):
        g='/'.join(y.replace('Creature.','') if y!='Creature' else '' for y in g.split('/'))
        E.append('N:N,%s,%s,%s,%s,%s'%('' if '' in g.split('/') else g,('-' if d.get('AddPower','0').startswith('-') else '')+num(d.get('AddPower'),sv,'0'),('-' if d.get('AddToughness','0').startswith('-') else '')+num(d.get('AddToughness'),sv,'0'),kws(d.get('AddKeyword','')),'o' if 'Other' in d['Affected'] else ''))
    if m in('ReduceCost','RaiseCost') and d.get('Type','Spell')=='Spell' and 'Self' not in d.get('ValidCard','Card') and d.get('Amount','').isdigit() and not any(k in d for k in('IsPresent','CheckSVar','ValidTarget','OnlyFirstSpell','Color','Condition','ValidSpell','EffectZone','MinMana','PlayerTurn','Phases')) and d.get('Activator','') in('','You','Opponent'):
      flt=[]
      for part in d.get('ValidCard','Card').split(','):
        mods=[x for x in re.split(r'[.+]',part) if x not in('Card','YouCtrl','YouOwn','OppCtrl')]
        mods=['@' if x=='ChosenType' else x for x in mods]
        if any(x!='@' and not re.match(r'(non)?[A-Z][a-z]+$',x) or re.search(r'Chosen[^T]|Shares|Wasn|Was|Cast|Is[A-Z]|MultiColor|MonoColor|Historic|Named',x) for x in mods):flt=None;break
        flt.append('.'.join(mods))
      if flt:E.append('N:c,%s,%s%s,%s'%('/'.join(flt),'-' if m=='ReduceCost' else '',d['Amount'],{'You':'Y','Opponent':'O','':'A'}[d.get('Activator','')]))
    if m=='AlternativeCost' and 'Card.Self' in d.get('ValidCard',''):
      if 'IsCommander' in d.get('IsPresent',''):kw+='z'
      elif 'ExileFromHand' in d.get('Cost',''):kw+='Z'
    if m=='ReduceCost' and 'Card.Self' in d.get('ValidCard','') and not any(k in d for k in('CheckSVar','IsPresent','ValidTarget','Color')):
      q=num(d.get('Amount'),sv)
      if q not in('?','x'):E.append('N:r,'+q)
    if d.get('CharacteristicDefining') and d.get('SetPower'):
      q=num(d['SetPower'],sv)
      if q!='?':E.append('N:p,'+q)
    if m=='CantBeCast' or (m=='CantBeCountered' ) :kw+='U' if 'Self' in d.get('ValidCard',d.get('ValidSA','')) else ''
  for r in Rr:
    d=prm(r)
    if d.get('Event')=='Moved' and d.get('Destination')=='Battlefield' and 'Card.Self' in d.get('ValidCard',''):
      x=sv.get(d.get('ReplaceWith',''),'')
      if re.search(r'DB\$ Tap\b',x) and 'Unless' not in x and 'Condition' not in x and 'IsPresent' not in r and 'CheckSVar' not in r:kw+='t'
    if d.get('Event')=='Moved' and d.get('Destination')=='Graveyard' and 'ActiveZones' in d and 'Self' not in d.get('ValidCard','') and 'Exile' in d.get('ReplaceWith','')+sv.get(d.get('ReplaceWith',''),''):E.append('N:Y,'+('O' if 'Opp' in r else 'A'))
    if d.get('Event')=='Counter' and 'Self' in r:kw+='U'
  o_=f.get('Oracle','')
  if 'Land' in typ and re.search("return a land you control to its owner's hand",o_) and not any(x.startswith('e:k') for x in E):E.append('e:k,1')
  if 'Land' in typ and 't' not in kw:
    if 'pay 2 life. If you don' in o_ :E.append('N:t,$')
    elif (q:=re.search(r'enters tapped unless you control (?:a|an) (\w+)(?: or (?:a|an) (\w+))?\.',o_)):E.append('N:t,'+'/'.join(x for x in q.groups() if x))
    elif re.search('unless you control two or more basic',o_):E.append('N:t,b2')
    elif re.search('unless you control two or fewer other lands',o_):E.append('N:t,f2')
    elif re.search('unless you control two or more other lands',o_):E.append('N:t,s2')
    elif (q:=re.search(r'reveal (?:a|an) (\w+) or (\w+) card from your hand. If you don',o_)):E.append('N:t,h/'+q[1]+'/'+q[2])
  for t_ in T:
    d=prm(t_);m=d.get('Mode');v=d.get('ValidCard','');tr=None;tr2=None;x=d.get('Execute')
    att=re.search(r'EquippedBy|EnchantedBy|AttachedBy',v+d.get('ValidSource',''))
    if m=='TapsForMana' and att and re.match('DB\\$ Mana',sv.get(x,'')):
      E.append('N:xm,'+(re.sub('[^WUBRGC]','',prm(sv[x]).get('Produced','').replace('Chosen','').replace('Any','')) or 'WUBRG'));continue
    if m=='TapsForMana' and d.get('Activator','You')=='You' and re.match('DB\\$ Mana',sv.get(x,'')) and v.split('.')[0] in('Land','Swamp','Island','Forest','Mountain','Plains'):
      E.append('N:g,%s,%s'%('' if v.startswith('Land') else v.split('.')[0],'*' if 'Reflected' in sv[x] else re.sub('[^WUBRGC]','',prm(sv[x]).get('Produced','')) or '*'));continue
    x=d.get('Execute')
    if x not in sv:continue
    F=lambda q:vf(q)
    slf=[p for p in v.split(',') if 'Self' in p];oth=','.join(p for p in v.split(',') if 'Self' not in p);fo=vf(oth) if oth else None
    if m=='ChangesZone':
      o,de=d.get('Origin','Any'),d.get('Destination','Any')
      if att:
        if o=='Battlefield' and de in('Graveyard','Any'):tr='xd'
      elif de=='Battlefield':
        if slf:tr='e'
        if fo is not None and 'YouCtrl' in oth:tr2='n='+fo
        elif fo is not None and 'OppCtrl' in oth:tr2='m='+fo
        elif fo is not None and oth:tr2='nA='+fo
      elif o=='Battlefield' and de in('Graveyard','Any'):
        if slf:tr='dS'
        if fo is not None and ('YouCtrl' in oth or 'YouOwn' in oth):tr2='dY='+(fo or 'Creature')
        elif fo is not None and 'Opp' in oth:tr2='dO='+(fo or 'Creature')
        elif fo is not None:tr2='dA='+(fo or 'Creature')
        if tr=='dS' and tr2 and tr2[:2]=='dA':tr=None
    elif m=='Phase':
      p=d.get('Phase','');vp=d.get('ValidPlayer','You')
      base='bc' if p=='BeginCombat' else 'u' if p in('Upkeep','Draw','Main1') or p=='Main' and d.get('PhaseCount')!='2' else 'z' if p=='End of Turn' else None
      if base:
        if 'EnchantedController' in vp or 'EquippedController' in vp or 'AttachedController' in vp:tr='x'+base
        elif vp=='You':tr=base
        elif vp=='Opponent':tr=base+'O'
        elif vp=='Player' or 'ValidPlayer' not in d:tr=base+'A'
    elif m in('SpellCast','SpellCastOrCopy'):
      if 'Card.Self' in v:tr='cs'
      else:
        g=vf(v) if v else '';ap=d.get('ValidActivatingPlayer','')
        n2=d.get('ActivatorThisTurnCast','')
        if g is not None and not d.get('TargetsValid') and not d.get('ValidSA'):
          tr=('c' if ap=='You' else 'C' if 'Opponent' in ap else 'cA')+('2' if n2=='EQ2' else '')+'='+g
          if n2 and n2!='EQ2':tr=None
    elif m=='Cycled' and 'Self' in v:tr='y'
    elif m=='Exploited' and 'Self' in d.get('ValidSource',''):tr='e~|&S!Creature!1'
    elif m=='LifeGained' and d.get('ValidPlayer')=='You':tr='lg'
    elif m in('LifeLost','LifeLostAll') and d.get('ValidPlayer')=='You':tr='ll'
    elif m=='Sacrificed' and d.get('ValidPlayer','You')=='You' and v and not slf and fo is not None:tr='X='+fo
    elif m=='Attacks':
      if att:tr='xk'
      elif slf:tr='k'
      elif 'YouCtrl' in v and fo is not None:tr='k='+fo
    elif m=='AttackersDeclared' and 'You' in d.get('AttackingPlayer',''):tr='k2'
    elif m in('DamageDone','DamageDoneOnce') and 'Self' in d.get('ValidTarget','') and 'ValidSource' not in d:tr='dd'
    elif m in('DamageDone','DamageDoneOnce') and 'YouCtrl' in d.get('ValidTarget','') and 'ValidSource' not in d and 'You,' not in d['ValidTarget'] and vf(d['ValidTarget']) is not None:tr='dd='+vf(d['ValidTarget'])
    elif m in('DamageDone','DamageDoneOnce','DamageDoneOnceByController') and d.get('CombatDamage')=='True' and ('Player' in d.get('ValidTarget','') or 'Opponent' in d.get('ValidTarget','')):
      vs=d.get('ValidSource','')
      if att:tr='xh'
      elif 'Self' in vs:tr='h'
      elif 'YouCtrl' in vs and vf(vs) is not None:tr='H='+vf(vs)
    cnd=''
    if d.get('IsPresent') and m!='Attacks':
      q=re.match(r'(.+)$',d['IsPresent']);g=vf(d['IsPresent']) if 'YouCtrl' in d['IsPresent'] else None;cmp=re.match(r'GE(\d+)$',d.get('PresentCompare','GE1'))
      if g and cmp and 'PresentZone' not in d:cnd='?ctl!'+g+'!'+cmp[1]
      elif tr!='e':tr=tr2=None
    if d.get('ResolvedLimit')=='1' or d.get('ActivationLimit')=='1':cnd+='?o1' if not cnd else ''
    if (d.get('CheckSVar') or 'Condition' in d) and tr!='e':
      tr=tr2=None
    if x not in sv:continue
    cst=prm(sv[x]).get('Cost','') if 'AB$' in sv[x][:8] or ('AB' in prm(sv[x])) else ''
    if cst and '~' not in (tr or ''):cnd+='~'+acost(cst)[1:]
    for tt in(tr,tr2):
      if tt:E+=[tt+cnd+':'+q for q in eff(sv[x],sv)]
    tr=None
    if tr:E+=[tr+':'+q for q in eff(sv[x],sv)]
  mana=('%s:%s:%s'%(mc,ma,mf)) if mc and ma!='0' else ''
  if 'Mana' in typ:pass
  pt=f.get('PT','') or f.get('Loyalty','') or f.get('Defense','')
  ora=re.sub(r'\([^)]*\)','',f.get('Oracle',''))
  ci=set(c for s in re.findall(r'\{([^}]*)\}',ora) for c in s if c in'WUBRG')|set(c for c in cost(f.get('ManaCost','')) if c in'WUBRG')|set(mc if 'Land' in typ and len(mc)<5 else '')
  cmd='can be your commander' in ora
  return f,cost(f.get('ManaCost','no cost')),typ,pt,kw,mana,E,ci,cmd
def TK(n):return str(tok(n))
SEA='Kraken/Leviathan/Octopus/Serpent/Whale'
NS='.'.join('non'+x for x in SEA.split('/'))
OVR={'Contaminated Ground':['N:K,L'],"Mystic Forge":['N:tp,Artifact','a|Tp1:?'],'Scrap Trawler':['dY=Artifact:h,1,Artifact,h,<','dS:h,1,Artifact,h,<'],'Mishra, Tamer of Mak Fawa':['N:ua'],
'Etali, Primal Storm':['k:et2'],'Master Transmuter':['aU|T:k,1,Artifact','aU|T:pa,1,Artifact,'],'Emry, Lurker of the Loch':['N:r,nArtifact','e:I,4,Y','a|T:zg,Artifact'],
'Smelting Vat':['a1|T&S!Artifact!1!o:sv'],'Strionic Resonator':['a2|T:?'],'Lithoform Engine':['a2|T:?'],"Gonti's Aether Heart":['e:qc,2','n=Artifact:qc,2','a|sq8:Z'],
'Chromatic Lantern':['N:ln'],'Temple Altisaur':['N:pv,Dinosaur'],'Oni-Cult Anvil':['dY=Artifact?o1:O,1,%s,Y'%TK('c_1_1_a_construct'),'a|T&S!Artifact!1:L,1,O','a|T&S!Artifact!1:H,1'],
'The Golden Throne':['a|T&S!Creature!1:M,WUBRG,3'],'Obeka, Brute Chronologist':['a|T:et'],'Wayta, Trainer Prodigy':['a2G|T:F,C'],'Kogla and Yidaro':['e:F,S'],
'Kappa Cannoneer':['n=Artifact:P,1,S','n=Artifact:b,0,0,0','e:P,1,S'],'Skysovereign, Consul Flagship':['e:K,cp,#3,1,,','k:K,cp,#3,1,,','a|:cw,3'],
'Domri, Anarch of Bolas':['N:N,,1,0,,','L+1:M,RG,1','L-2:F,C'],'Grow from the Ashes':['S:R,1,b'],'Patriar\'s Seal':['a1|T:ut,Creature.Legendary'],
'Tail Swipe':['S:F,C'],'Three Tree City':['a2|T:M,WUBRG,n@'],'Forerunner of the Empire':['e:U','n=Dinosaur:W,c,#1,A,'],'Saheeli, the Gifted':['L+1:O,1,%s,Y'%TK('c_1_1_a_servo')],
'Fell Gravship':['e:I,3,Y','e:h,1,Creature/Spacecraft,h'],'Starting Column':['a|Ts:?'],'Glint Raker':['N:B,hArtifact,0,','h:D,1,Y'],'Esper Sentinel':['C=nonCreature:D,1,Y'],'Snuff Out':['S:K,c,d,1,B,Creature.nonBlack','N:al,4'],'Living Death':['S:X'],'Reanimate':['S:J,1,A,Creature','S:L,tm,Y'],'Living End':['S:X'],'Animate Dead':['e:J,1,A,Creature'],'Necromancy':['e:J,1,A,Creature'],'Dance of the Dead':['e:J,1,A,Creature'],
'Zul Ashur, Lich Lord':['a|T:zg,Zombie'],'Necropotence':['N:s','a|p1:nec'],'Lord of the Accursed':['N:N,Zombie,1,1,,o','a1B|T:B,0,0,M'],
'Thornbite Staff':['q4|:at','N:A,0,0,,w','Ga2|T:K,cpf,#1,1,'],"Spymaster's Vault":['N:t,Swamp','aB|T:D,dn,Y','aB|T:Q,dn,Y'],
'Lost Monarch of Ifnir':['M?zh:I,3,Y','M?zh:h,1,Creature,h'],"Patriarch's Bidding":['S:J,9,E,@'],'Exhume':['S:J,1,E,Creature'],'Zombie Apocalypse':['S:J,9,Y,Creature.Zombie','S:W,c,d,A,Human'],
'Call to the Grave':['uA:E,c,1,P,Creature.nonZombie'],'Flare of Malice':['S:E,cp,1,O,'],'Gravecrawler':['N:f,gc,,Zombie'],'Rot Hulk':['e:J,fo,Y,Creature.Zombie'],
'Noxious Ghoul':['e:W,c,-1,A,nonZombie','n=Zombie:W,c,-1,A,nonZombie'],'Undead Butler':['e:I,3,Y','dS:h,1,Creature,h'],'Zombie Master':['N:N,Zombie,0,0,s,o'],
'Mikaeus, the Unhallowed':['N:N,nonHuman,1,1,u,o'],'Cryptbreaker':['a1B|T&D!1:O,1,%s,Y'%TK('b_2_2_zombie')],
'Shilgengar, Sire of Famine':['a|&S!Creature!1!o:O,ang,%s,Y'%TK('c_a_blood_draw'),'a(WB)(WB)(WB)|&S!Blood!6:J,9,Y,Creature'],
'Mirkwood Bats':['tc:L,1,O','X=token:L,1,O'],'Court of Grace':['e:m','u?mon:O,1,%s,Y'%TK('w_4_4_angel_flying'),'u?nmon:O,1,%s,Y'%TK('w_1_1_spirit_flying')],
'Skyline Despot':['e:m','u?mon:O,1,%s,Y'%TK('r_5_5_dragon_flying')],'Vilis, Broker of Blood':['aB|p2:K,c,-1,1,,','ll:D,@,Y'],'Angel of Suffering':['N:S'],
'Firja, Judge of Valor':['c2=:D,1,Y','c2=:I,2,Y'],'Mesmeric Orb':['N:o'],'Eerie Interlude':['S:e,A'],'Ghostway':['S:e,A'],'Land Tax':['u?lt:R,3,h'],
'Stitch Together':['S?gy7:J,1,Y,Creature','S?ngy7:h,1,Creature,h'],'Damn':['S:K,c,d,1,,','o2WW:W,c,d,A,'],
"Firja's Retribution":['C1:O,1,%s,Y'%TK('w_4_4_angel_warrior_flying_vigilance'),'C2:?','C3:B,0,0,2'],'Luminarch Ascension':['zO?nl:qc,1','a1W|q4:O,1,%s,Y'%TK('w_4_4_angel_flying')],
'The Creation of Avacyn':['C1:U,x','C2:?','C3:px'],'Righteous Valkyrie':['n=Cleric/Angel:H,tt','N?l47:N,,2,2,,'],
'Westvale Abbey':['a5|Tp1:O,1,%s,Y'%TK('wb_1_1_human_cleric'),'a5|T&S!Creature!5:tf'],'Incarnation Technique':['S:I,5,Y','S:J,1,Y,Creature'],
'Displacer Kitten':['c=nonCreature:e,1'],'Sentinel Tower':['c=Instant/Sorcery:K,cpf,#sc,1,,'],'Brain Freeze':['S:I,sc*3,T'],
"Trespasser's Curse":['N:K,P','m=Creature:L,1,X','m=Creature:H,1'],"Sage's Reverie":['N:K,+','e:D,nAura,Y','N:A,nAura,nAura,,'],'Light of Promise':['N:K,+','lg:P,@,X'],
'Soul Link':['N:K,+','N:A,0,0,L,'],'Well of Lost Dreams':['lg~1|:D,1,Y'],'Dying Wish':['N:K,+','xd:L,tp,T','xd:H,tp'],'Curse of Vitality':['N:K,P'],
'Dragon Tempest':['n=Dragon:K,cpf,#nDragon,1,,'],'Atarka, World Render':['N:N,Dragon,0,0,2,'],'Earthquake Dragon':['N:r,MDragon'],
'Walking Atlas':['a|T:pl,1'],'Patron of the Moon':['a1|:pl,2'],'Terrain Generator':['a2|T:pl,1'],'Dakkon, Shadow Slayer':['N:y,nLand','L+1:v,2','L-3:K,c,x,1,,','L-6:J,1,Y,Artifact'],
'Sword of Hearth and Home':['q2|:at','N:A,2,2,,','xh:R,1,b'],'Second Sunrise':['S:dt,A'],"Faith's Reward":['S:dt,Y'],
'Arixmethes, Slumbering Isle':['N:z,5'],'Serpent of Yawning Depths':['N:N,%s,0,0,0,'%SEA],'Stormtide Leviathan':['N:St'],
"Kozilek's Unsealing":['c=Creature.mv7:D,3,Y','c=Creature.mv4.lt7:O,2,%s,Y'%TK('c_0_1_eldrazi_spawn_sac')],'Whelming Wave':['S:W,c,h,A,'+NS],
'Glarb, Calamity\'s Augur':['a|T:v,2'],'Tasha\'s Hideous Laughter':['S:I,8,O'],'Storm Cauldron':[],'Second Sunrise':['S:dt,A'],
'Uyo, Silent Prophet':[],'Karmic Guide':['e:J,1,Y,Creature']}
EXTRA=['\t'.join(['Xeketh, Revenist Faithful','1BGU','Legendary Creature Squid Warlock','*/*','UBG','','','N:E;ne:D,2,Y;ne:Q,1,Y']),
 '\t'.join(['The Noble Serpent','5BGU','Legendary Creature Serpent Noble','7/9','UBG','','','z:J,1,Y,'+'/'.join('Creature.'+x for x in SEA.split('/'))])]
rows=[];ORA={}
for d,_,fs in sorted(os.walk(R+'cardsfolder')):
  if 'upcoming' in d and 0:continue
  for fn in sorted(fs):
    if not fn.endswith('.txt'):continue
    t=open(d+'/'+fn,encoding='utf8').read()
    parts=re.split(r'\nALTERNATE\s*\n',t)
    try:F=[face(p) for p in parts[:2]]
    except Exception as e:print('ERR',fn,repr(e));continue
    if not F[0][0].get('Name') :continue
    ci=set().union(*[x[7] for x in F])
    mode=(re.search(r'AlternateMode:(\w+)',t) or [0,''])[1]
    for i,x in enumerate(F):
      f,c,typ,pt,kw,mana,E,_,cmd=x
      if i and not f.get('Name'):continue
      if re.search(r'Vanguard|Scheme|Phenomenon|Plane$|^Plane |Conspiracy|Dungeon|Attraction',typ):continue
      ORA[f['Name']]=[f.get('Oracle',''),1 if f['Name'] in OVR else 0]
      E=OVR.get(f['Name'],list(dict.fromkeys(E)))
      rows.append('\t'.join([('>' if i else '')+f['Name'],c,typ,pt,''.join(y for y in 'WUBRG' if y in ci) ,kw+('!' if cmd else ''),mana,';'.join(E),mode[:3] if i or len(F)>1 else '']).rstrip('\t'))
rows+=EXTRA
for x in rows:
  if x.startswith('Chun-Li, Countless Kicks\t'):rows.append(x.replace('Chun-Li, Countless Kicks','Zethi, Arcane Blademaster',1));break
out='\n'.join(rows)+'\n===\n'+'\n'.join(tokidx)
open('raw.txt','w').write(out);json.dump(ORA,open('ora.json','w'))
print(len(rows),len(out))
