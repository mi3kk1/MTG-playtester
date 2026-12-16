// Regeneration on other cards, goad and voting
const E=require('../src/engine.js'),{preList}=require('../src/decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let gut=0,bad=0;const A=(n,c,x='')=>{if(!c){bad++;console.log('FAIL',n,x)}else gut++};let id=9e5,g,P,Q,R;
E.RND=(()=>{let s=11;return()=>(s=(s*16807)%2147483647)/2147483647})();
const neu=(n=2)=>{const S=[{name:'You',ai:false,deck:E.parseDeck(preList('mish'))},{name:'Geg',ai:true,sm:false,deck:E.parseDeck(preList('rith'))},{name:'Dritt',ai:true,sm:false,deck:E.parseDeck(preList('rith'))}].slice(0,n);
  E.newGame(S,{lvl:0,stop:'smart',start:'me'});g=E.G;g.prompts=[];g.players.forEach(p=>{p.bf=[];p.hand=[];p.gy=[]});E.advance();g.players.forEach(p=>{p.hand=[]});[P,Q,R]=g.players};
const put=(k,o=0,x={})=>{const i={id:id++,k,o,c:o,...x};if(!E.find(k))throw k;g.players[o].bf.push(i);return i};
const fx=(k,op)=>E.find(k).fx.filter(f=>f.op===op);
const b=i=>E.byId(i.id),on=i=>!!b(i);
const T=(n,f,k)=>{try{neu(k);f()}catch(e){bad++;console.log('FAIL',n,String(e.stack||e).split('\n').slice(0,4).join(' | '))}};

// ---------- regeneration ----------
T('learned rules',()=>{
  A('Asceticism regenerates a target creature',fx('Asceticism','rg').some(f=>f.a[0]==='T'));
  A('Ezuri: another target Elf',fx('Ezuri, Renegade Leader','rg').some(f=>f.a[0]==='T'&&f.a[1]==='Elf'&&f.a[2]==='o'));
  A('Gaea\'s Embrace regenerates the enchanted creature',fx("Gaea's Embrace",'rg').some(f=>f.a[0]==='X'));
  A('Loxodon Hierarch regenerates each of your creatures',fx('Loxodon Hierarch','rg').some(f=>f.a[0]==='A'));
  A('Albino Troll still regenerates itself',fx('Albino Troll','rg').some(f=>!f.a[0]));
  A('Taunting Kobold goads',fx('Taunting Kobold','gd').some(f=>f.a[0]==='T'));
  A('Coercive Impetus: the enchanted creature is goaded',E.find('Coercive Impetus').fx.some(f=>f.op==='A'&&(f.a[3]||'').includes('g')));
});
T('regenerate target creature',()=>{
  const s=put('Asceticism'),c=put('Grizzly Bears'),f=fx('Asceticism','rg')[0];
  E.apply({...f,tg:c.id},P,s,undefined,{});A('shield',b(c).rg===1,JSON.stringify(b(c)));
  E.strike(b(c),'d',Q,{},'Murder');A('survives destroy',on(c));A('tapped',b(c).tap===1);A('shield used',!b(c).rg);
  E.strike(b(c),'d',Q,{},'Murder');A('second destroy kills',!on(c));
});
T('AI picks its own creature for regeneration',()=>{
  const s=put('Asceticism',1),c=put('Grizzly Bears',1),o=put('Serra Angel',0),f=fx('Asceticism','rg')[0];
  E.apply(f,Q,s,undefined,{});A('own creature',b(c).rg===1&&!b(o).rg);
});
T('regenerate the enchanted creature',()=>{
  const c=put('Grizzly Bears'),a=put("Gaea's Embrace",0,{at:c.id});g.at=1;
  E.apply(fx("Gaea's Embrace",'rg')[0],P,a,undefined,{});A('shield on the creature',b(c).rg===1&&!b(a).rg);
});
T('regenerate each creature you control',()=>{
  const h=put('Loxodon Hierarch'),c=put('Grizzly Bears'),o=put('Grizzly Bears',1);
  E.apply(fx('Loxodon Hierarch','rg')[0],P,h,undefined,{});A('both of mine',b(h).rg===1&&b(c).rg===1);A('not the opponent',!b(o).rg);
});
T('regeneration also saves from lethal damage',()=>{
  const c=put('Grizzly Bears',0,{rg:1,dmg:5});E.sba();A('alive and healed',on(c)&&!b(c).dmg&&b(c).tap===1);
});

// ---------- goad ----------
T('goad a target creature',()=>{
  const k=put('Taunting Kobold'),c=put('Grizzly Bears',1);
  E.apply({...fx('Taunting Kobold','gd')[0],tg:c.id},P,k,undefined,{});
  A('goaded by me',E.goaders(b(c)).includes(0)&&E.mustAtk(b(c)));
},3);
T('goaded creature attacks, and not the goader',()=>{
  const c=put('Grizzly Bears',1,{gd:[0]});put('Wall of Stone',0);
  g.active=1;const L2=E.pickAtk(Q);
  A('attacks',!!L2&&L2.some(a=>a.id===c.id),JSON.stringify(L2));A('not me',L2&&L2.find(a=>a.id===c.id)?.def===2,JSON.stringify(L2));
},3);
T('goaded with only the goader left: attacks the goader',()=>{
  const c=put('Grizzly Bears',1,{gd:[0]});g.active=1;const L2=E.pickAtk(Q);
  A('attacks me',!!L2&&L2.find(a=>a.id===c.id)?.def===0,JSON.stringify(L2));
},2);
T('goad ends at the goader\'s next turn',()=>{
  const c=put('Grizzly Bears',1,{gd:[0,2]});E.startTurn(P);A('my goad is gone',JSON.stringify(b(c).gd)==='[2]',JSON.stringify(b(c).gd));
  E.startTurn(R);A('all gone',!b(c).gd);
},3);
T('Aura goad: attacks someone other than the Aura\'s controller',()=>{
  const c=put('Grizzly Bears',1);put('Coercive Impetus',0,{at:c.id});g.at=1;
  A('goaded by me',JSON.stringify(E.goaders(b(c)))==='[0]');g.active=1;const L2=E.pickAtk(Q);
  A('attacks player 3',L2&&L2.find(a=>a.id===c.id)?.def===2,JSON.stringify(L2));
},3);
T('goad each creature your opponents control',()=>{
  const s=put('Disrupt Decorum',0),c=put('Grizzly Bears',1),d=put('Grizzly Bears',2),m=put('Grizzly Bears',0);
  E.apply(fx('Disrupt Decorum','gd')[0],P,s,undefined,{});A('opponents goaded',E.mustAtk(b(c))&&E.mustAtk(b(d)));A('mine not',!E.mustAtk(b(m)));
},3);
console.log(`${gut} ok, ${bad} failed`);if(bad)process.exitCode=1;
