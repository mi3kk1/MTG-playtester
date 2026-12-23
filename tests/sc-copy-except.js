// Copy exceptions (CR 707.9): "except it isn't legendary", "it's an artifact in addition to its other types",
// "it has flying", "with an additional +1/+1 counter". Written after cln and cp, see copyExcept in engine/copy-text.js.
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');
E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
const A=(n,c,x='')=>console.log(c?'ok  ':'FAIL',n,x);
let g,p,q;
function reset(){
  E.newGame([0,1,2,3].map(i=>({name:'P'+i,ai:i!==0,deck:E.parseDeck(preList('rith'))})),
    {net:{},start:'me',lvl:0,stop:'smart'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];
  [p,q]=g.players;
  for(const x of g.players){x.bf=[];x.hand=[];x.tr=[];x.cmd=[];}
}
const put=(owner,k)=>{const i={k,id:g.nid++,c:owner.i,o:owner.i};owner.bf.push(i);return i};
const cln=(me,target,ex)=>E.apply({op:'cln',a:['Creature','','',ex],tg:target.id},p,me,undefined,{x:3});
const typ=i=>E.card(i).t;

// "isn't legendary": a copy of a legendary creature, the legend rule leaves both
reset();
const ur=put(p,'Isamaru, Hound of Konda'),c1=put(p,'Clone');
cln(c1,ur,'nl');E.sba();
A('a nonlegendary copy of a legend is not legendary',!E.card(c1).leg&&!typ(c1).includes('Legendary'),typ(c1));
A('…and both stay on the battlefield (legend rule)',p.bf.includes(ur)&&p.bf.includes(c1));
// near miss: without the exception, the legend rule applies
reset();
const ur2=put(p,'Isamaru, Hound of Konda'),c2=put(p,'Clone');
cln(c2,ur2,'');
A('a plain copy of a legend stays legendary',E.card(c2).leg);

// "it's an artifact in addition to its other types" (Phyrexian Metamorph)
reset();
const angel=put(q,'Serra Angel'),m=put(p,'Clone');
cln(m,angel,'t:Artifact');
A('the copy is an artifact creature',/\bArtifact\b/.test(typ(m))&&E.card(m).cr&&E.pow(m)===4,typ(m));
A('…and an artifact for filters',E.fit(m,'Artifact',p));
A('…the original is untouched',!/Artifact/.test(typ(angel)));

// exceptions are copiable values: a copy of the copy keeps them (CR 707.9b)
const m2=put(p,'Clone');cln(m2,m,'');
A('a copy of the artifact copy is an artifact too',/\bArtifact\b/.test(typ(m2)),typ(m2));

// keywords and counters
reset();
const bear=put(q,'Grizzly Bears'),v=put(p,'Clone');
cln(v,bear,'k:F+c:1');
A('"it has flying" and an additional +1/+1 counter',E.has(v,'F')&&E.pow(v)===3&&E.tou(v)===3,E.pow(v)+'/'+E.tou(v));
reset();
const bear2=put(q,'Grizzly Bears'),x=put(p,'Clone');
cln(x,bear2,'c:X');
A('X additional counters (Altered Ego, X=3)',E.pow(x)===5,E.pow(x)+'/'+E.tou(x));

// a planeswalker copy gets a loyalty counter instead (Spark Double)
reset();
const pw=put(p,'Ajani Goldmane'),sd=put(p,'Clone');
E.apply({op:'cln',a:['Planeswalker','','','c:1+nl'],tg:pw.id},p,sd,undefined,{});
A('a planeswalker copy enters with one more loyalty and is not legendary',sd.loy===+E.card(pw).loy+1&&!E.card(sd).leg,sd.loy+' '+typ(sd));

// token copies take the same exceptions (cp, eighth slot)
reset();
const leg=put(p,'Isamaru, Hound of Konda'),src=put(p,'Mirror Image');
E.apply({op:'cp',a:['T','Creature','','','','','','nl'],tg:leg.id},p,src,undefined,{nd:1});
const tok=p.bf.find(i=>i.tk);
A('a token copy with "isn\'t legendary"',tok&&!E.card(tok).leg,tok&&typ(tok));

// cast for real: a clone with X in its cost gets X counters once, from its exception (Altered Ego, X=3)
reset();
put(p,'Grizzly Bears');
const ego={k:'Altered Ego',id:g.nid++,c:q.i,o:q.i};
const egoFx=E.card(ego).fx;
E.card(ego).fx=[{tr:'e',op:'cln',a:['Creature','','','c:X']}];
g.active=q.i;g.stack.push({p:q.i,c:ego,id:ego.id,x:3,fx:[]});
E.resolve();while(g.stack.length)E.resolve();E.sba();
const egoNow=q.bf.find(i=>i.id===ego.id);
A('a cast Altered Ego with X=3 is a 5/5 with three counters, not six',!!egoNow&&E.card(egoNow).n==='Grizzly Bears'&&egoNow.p1===3&&E.pow(egoNow)===5,egoNow&&(egoNow.p1+' '+E.pow(egoNow)));
// near miss: a 0/0 with X in its cost and no copy ability still gets X counters
reset();
const hydra={k:'Endless One',id:g.nid++,c:q.i,o:q.i};
g.active=q.i;g.stack.push({p:q.i,c:hydra,id:hydra.id,x:3,fx:[]});
E.resolve();E.sba();
const hy=q.bf.find(i=>i.id===hydra.id);
A('a 0/0 with X and no copy ability still enters with X counters',!!hy&&hy.p1===3,hy&&hy.p1);
E.card(ego).fx=egoFx;

// a token copy of a planeswalker with an additional loyalty counter
reset();
const aj=put(p,'Ajani Goldmane'),src2=put(p,'Mirror Image');
E.apply({op:'cp',a:['T','Planeswalker','','','','','','c:1'],tg:aj.id},p,src2,undefined,{nd:1});
const pwTok=p.bf.find(i=>i.tk);
A('a token copy of a planeswalker with c:1 has one more loyalty',!!pwTok&&pwTok.loy===+E.card(aj).loy+1,pwTok&&pwTok.loy);
