// Which automatic cards name a trigger in their text that their data doesn't have? Run from the repository root:
//   node tools/trigger-check.js
// Each hit is a card that counts as automatic although part of its text never happens. Check it against ora.json and
// fix it in src/rules.js (or mark it un:1 with a ? prompt). Back faces of double-faced cards are skipped.
const path=require('path'),fs=require('fs'),S=path.join(__dirname,'..','src');
const E=require(path.join(S,'engine.js'));E.loadDB(fs.existsSync(path.join(S,'cards.txt'))?fs.readFileSync(path.join(S,'cards.txt'),'utf8'):require('zlib').gunzipSync(fs.readFileSync(path.join(S,'cards.gz'))).toString());
const ora=JSON.parse(fs.readFileSync(path.join(S,'ora.json'),'utf8'));
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const P=[
 ['enters',t=>/(^|\n)When(ever)? (~|this creature|this permanent|this artifact|this enchantment) enters/.test(t),f=>/^e/.test(f.tr)],
 ['dies',t=>/(^|\n|, )[Ww]hen(ever)? ~ dies/.test(t),f=>/^d[SA]/.test(f.tr)],
 ['attacks',t=>/(^|\n)Whenever ~ attacks/.test(t),f=>/^(k|ubk)/.test(f.tr)],
 ['upkeep',t=>/(^|\n)At the beginning of your upkeep/.test(t),f=>/^u/.test(f.tr)||f.op==='up'||f.op==='cu'],
 ['end step',t=>/(^|\n)At the beginning of your end step/.test(t),f=>/^z/.test(f.tr)],
 ['combat damage',t=>/(^|\n)Whenever ~ deals combat damage to a player/.test(t),f=>/^h/.test(f.tr)],

 ['cast',t=>/(^|\n)Whenever you cast (?!a spell that targets ~)/.test(t),f=>/^c/.test(f.tr)||f.op==='xe'],
 ['each upkeep',t=>/(^|\n)At the beginning of each upkeep/.test(t),f=>/^u/.test(f.tr)],
 ['gain life',t=>/(^|\n)Whenever you gain life/.test(t),f=>f.tr==='lg'||/^lg/.test(f.tr)],
 ['creature you control dies -> dY',t=>/(^|\n)Whenever (a|another) (nontoken )?creature you control dies/.test(t),f=>/^dY/.test(f.tr)],
 ['creature opp controls dies -> dO',t=>/(^|\n)Whenever a creature an opponent controls dies/.test(t),f=>/^dO/.test(f.tr)],
 ['any creature dies -> dA',t=>/(^|\n)Whenever (a|another) (nontoken )?creature dies/.test(t),f=>/^dA/.test(f.tr)||(/^dY/.test(f.tr)&&0)],
 ['creature enters under your control -> n',t=>/(^|\n)Whenever (a|another) (nontoken )?creature you control enters/.test(t),f=>/^n(?!A)/.test(f.tr)||/^e/.test(f.tr)&&0],
 ['any creature enters -> nA',t=>/(^|\n)Whenever (a|another) (nontoken )?creature enters(?! (the battlefield )?under)/.test(t),f=>/^nA/.test(f.tr)],
 ['landfall',t=>/(^|\n)(Landfall — )?Whenever a land you control enters/.test(t),f=>/^n/.test(f.tr)],
];
const R={};let auto=0;
for(const [n,[t0]] of Object.entries(ora)){if(n.includes('//'))continue;const c=E.find(n);if(!c||E.norm?.(c.n)!==E.norm?.(n)&&c.n!==n||c.back&&c.back.n===n||c.un||c.fx.some(f=>f.op==='?'))continue;auto++;
  const short=n.split(',')[0],t=t0.replace(/\\n/g,'\n').replace(new RegExp(esc(n),'g'),'~').replace(new RegExp('\\b'+esc(short)+'\\b','g'),'~');
  for(const [k,has,ok] of P)if(has(t)&&!c.fx.some(ok))(R[k]??=[]).push(n)}
console.log('automatic cards',auto);for(const k in R)console.log(k,R[k].length,R[k].slice(0,12).join(' | '));
