// Smart mana payments. Exercise both plan previews and committed casts.
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');
E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
const check=(name,ok)=>{console.log(ok?'ok':'FAIL',name);if(!ok)process.exitCode=1};
function setup(lands,hand){
  E.newGame(['shil','rith'].map((k,i)=>({name:k,ai:!!i,deck:E.parseDeck(preList(k))})),{lvl:0,stop:'smart',start:'me'});
  const g=E.G,p=g.players[0];
  g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.stack=[];
  const item=k=>({k,id:g.nid++,o:0,c:0});
  p.bf=lands.map(item);p.hand=hand.map(item);p.pool={};
  return p;
}
function sequence(name,lands,hand){
  const p=setup(lands,hand),[first,next]=p.hand,old=JSON.stringify(p);
  const pay=E.canCast(p,first);
  check(name+' preview is stable',!!pay&&JSON.stringify(E.canCast(p,first))===JSON.stringify(pay)&&JSON.stringify(p)===old);
  E.cast(p,first,{pay});
  check(name+' leaves next spell payable',!!E.canCast(p,next));
}
const U='Island',W='Plains',R='Mountain';
sequence('six lands',[U,W,R,U,W,R],['Darksteel Ingot','Cancel']);
sequence('colored plus generic',[U,U,W,R],['Silvercoat Lion','Counterspell']);
sequence('flexible source',[U,'Tundra',R],['Sol Ring','Counterspell']);
sequence('two distinct colors',[W,W,U,U],['Mind Stone',"Dovin's Veto"]);
sequence('colorless requirement',['Wastes',W,R,U],['Sol Ring','Matter Reshaper']);
{
  const p=setup([U,U,R],['Sol Ring','Counterspell']);
  E.tapMana(p,p.bf[2]);
  const pay=E.canCast(p,p.hand[0]);
  check('spends floating mana without retapping',p.bf[2].tap&&pay.pl.tap.length===0&&!pay.pl.pool.R);
}
{
  const p=setup([U,U,'Lotus Petal'],['Sol Ring','Counterspell']);
  const pay=E.canCast(p,p.hand[0]);
  check('never sacrifices extra resources to preserve colors',!pay.pl.tap.includes(p.bf[2].id));
}
{
  const p=setup([W,W,U,U],['Mind Stone',"Dovin's Veto"]);
  for(const i of p.bf)E.tapMana(p,i);
  const pl=E.canCast(p,p.hand[0]).pl;
  check('spends only spare floating colors',pl.pool.W===1&&pl.pool.U===1&&!pl.tap.length);
}
{
  const p=setup([U,U,W,R],['Mind Stone','Counterspell','Lightning Bolt','Shock']);
  const pl=E.canCast(p,p.hand[0]).pl;
  check('prefers two affordable follow-ups over one',!pl.tap.includes(p.bf[3].id));
}
{
  const p=setup([W,W,R],['Counterspell','Sol Ring']);
  check('never makes an illegal payment legal',!E.canCast(p,p.hand[0]));
}
