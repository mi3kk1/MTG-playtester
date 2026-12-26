// node test/cards.test.js ENGINE_REPO
const fs=require('fs'),zlib=require('zlib'),R=process.argv[2]||require('./pw.cjs').ENGINE;
const E=require(R+'/src/engine.js');E.loadDB(zlib.gunzipSync(fs.readFileSync(R+'/src/cards.gz')).toString());
const C=require('../src/cards.js').makeCards(E);C.init();
console.log('creatures',C.CR.length,'legends',C.LEG.length,'spells',Object.entries(C.SP).map(([k,v])=>k+':'+v.length).join(' '));
console.log('not automatic:',C.inited.miss.join('; '));
for(let q=0;q<4;q++)console.log(C.RNAME[q],C.CR.filter(n=>C.rarity(n)===q).length,C.rng(q+3).mix(C.CR.filter(n=>C.rarity(n)===q)).slice(0,14).join(' | '));
for(const [cmd,tribe,tier] of [['Danitha Capashen, Paragon','Knight Soldier',0],['Krenko, Mob Boss','Goblin',3]]){const d=C.build({cmd,tribe,tier,seed:5});console.log(cmd,C.check(d),d.cards.map(x=>x[1]>1?x[1]+' '+x[0]:x[0]).join(', '))}
