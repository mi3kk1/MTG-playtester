// Every card and token must have a readable text: the wording code runs over the whole database without a page.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const ctx=vm.createContext({console,structuredClone,setTimeout,module:{exports:{}},data:fs.readFileSync('cards.txt','utf8')});
const run=code=>vm.runInContext(code,ctx);
const ui=fs.readFileSync('ui.js','utf8'),words=ui.slice(ui.indexOf('const KN='),ui.indexOf('/*CARDTEXT*/')); // the keyword names
run(fs.readFileSync('engine.js','utf8')+'\n'+words+fs.readFileSync('ui-cardtext.js','utf8')+`
;globalThis.texts=()=>{
  loadDB(data);const bad=[];let n=0;
  const say=(k,c)=>{try{for(const t of descr(c))if(typeof t!=='string'||/\\bundefined\\b|\\bNaN\\b|\\[object/.test(t))bad.push(k+': '+t)}catch(e){bad.push(k+': '+e.message)}
    // descr() words the static ones itself
    for(const f of c.fx||[])if(!(f.tr==='N'&&'KtzpryfA'.includes(f.op)))try{n++;const t=trT(f)+fxT(f);if(/\\bundefined\\b|\\bNaN\\b|\\[object/.test(t))bad.push(k+' ['+f.op+']: '+t)}catch(e){bad.push(k+' ['+f.op+']: '+e.message)}};
  for(const k of DB.keys())say(k,card({k}));
  TOK.forEach((c,x)=>say('token '+x,c));
  return{bad,n,cards:DB.size};
};
globalThis.one=k=>descr(card({k:norm(k)})).join(' | ');`);
const {bad,n,cards}=ctx.texts();
assert.ok(cards>30000&&n>40000,`only ${cards} cards and ${n} rules read`);
assert.deepEqual([...bad],[]);
// parts of an instruction for one player's permanents, with and without a slash
assert.match(ctx.one('Sleep'),/tap all creatures target player controls; they don’t untap/i);
assert.match(ctx.one('Lich'),/you lose the game/i);
assert.match(ctx.one("Tilonalli's Crown"),/deal 1 damage to the enchanted creature/i);
console.log('ok every card and token has a readable text ('+n+' rules)');
