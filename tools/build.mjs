// Builds the game. Replaces the former src/sync-ai.sh and src/build.py, so a build needs only Node.
//   1. src/merge.js        Forge data + learn.js + rules.js → src/cards.txt, src/cards.gz
//   2. sync AI             src/ai.js → the block between /*AI-START*/ and /*AI-END*/ in src/engine.js
//   3. assemble            one HTML file with engine, decks, interface and the card data
// Output: src/out/Commander-Playtester.html, src/out/Commander-Playtester_vNN.html, src/out/test.html, docs/index.html
// Usage: node tools/build.mjs        (or: bash build.sh, npm run build)
//
// The output is the same on every platform: text inputs are read with \n line ends (like Python's text mode,
// which the old build used), and merge.js writes the gzip header with a fixed OS byte.
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src'), OUT = join(SRC, 'out');
const text = f => readFileSync(join(SRC, f), 'utf8').replace(/\r\n?/g, '\n');
const b64 = f => readFileSync(join(SRC, f)).toString('base64');
// String.replace would treat "$&" etc. in the replacement specially; Python's str.replace does not.
const replaceAll = (s, a, b) => s.split(a).join(b);

// ---- 1. card data
execFileSync(process.execPath, ['merge.js'], { cwd: SRC, stdio: 'inherit' });

// ---- 2. copy the opponents from ai.js into engine.js (kept in sync so engine.js also runs on its own)
syncAI();
function syncAI() {
  const file = join(SRC, 'engine.js'), raw = readFileSync(file, 'utf8');
  const nl = raw.includes('\r\n') ? '\r\n' : '\n', start = '/*AI-START*/' + nl, end = '/*AI-END*/';
  const a = raw.indexOf(start), b = raw.indexOf(end);
  if (a < 0 || b < a) throw new Error('engine.js: markers /*AI-START*/ and /*AI-END*/ not found');
  const ai = readFileSync(join(SRC, 'ai.js'), 'utf8').replace(/\r\n?/g, '\n').replace(/\n/g, nl);
  const next = raw.slice(0, a + start.length) + ai + raw.slice(b);
  if (next !== raw) writeFileSync(file, next);
}

// ---- 3. assemble the page
const cards = b64('cards.gz'), ids = b64('ids.bin');
const eng = text('engine.js').split('if(typeof module')[0] + text('learn.js');
const dk = text('decks.js').split('if(typeof module')[0];
const version = text('VERSION').trim().split(/\s+/);
if (version.length !== 2 || !/^\d+$/.test(version[0])) throw new Error('src/VERSION must be "<number> <date>", e.g. "17 2026-12-16"');
const [VN, VD] = version;
const VT = `Version ${VN}, ${VD}`;
const H = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Commander Playtester</title>
<meta name="claude:search" content="Playtester and goldfish simulator for Magic: The Gathering Commander. Paste your own decklist and up to three opposing lists and play against simulated opponents that counter spells, remove creatures, cast board wipes and attack. Dark teal game table with cards, stack, log and undo.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@400;700&family=Grenze:wght@600;700&display=swap">
</head><body>
`;
const ui = text('ui.html');
const END = '}</script></body></html>';
const js = '<script>{\n' + eng + dk + replaceAll(replaceAll(text('ui.js'), '/*LEARN*/', text('learn-ui.js')), '/*VERSION*/', VT) + END;
const data = '<script>window.CARDS="' + cards + '";window.IDS="' + ids + '"</script>';
mkdirSync(OUT, { recursive: true });
const page = H + ui + data + js;
writeFileSync(join(OUT, 'Commander-Playtester.html'), page);

// test build with access to the game state (used by the Playwright tests and tools/command-reference.py)
const T = `globalThis.TT={get G(){return G},get U(){return U},E:(s)=>eval(s),id:9e5,
neu(my='shil',op='rith'){RND=Math.random;newGame([{name:'You',ai:false,deck:parseDeck(preList(my))},{name:'Opp',ai:true,deck:parseDeck(preList(op))},{name:'Opp2',ai:true,deck:parseDeck(preList(op))}],{lvl:0,stop:'smart',start:'me'});U=U0();undo=[];G.prompts=[];G.players.forEach(p=>{p.lib.push(...p.hand,...p.gy);p.bf=[];p.hand=[];p.gy=[]});advance();G.players.forEach(p=>{p.lib.push(...p.hand);p.hand=[]});G.prompts=[];G.mine=1;go()},
put(k,z='bf',o=0,x={}){const i={id:this.id++,k,o,c:o,...x};if(!find(k))throw k;if(z==='top')G.players[o].lib.unshift(i);else G.players[o][z].push(i);return i.id},
tok(s,n=1,o=0){const R=[];for(let j=0;j<n;j++){const i={id:this.id++,t:tokIx(s),o,c:o};G.players[o].bf.push(i);R.push(i.id)}return R},
L(k,n,o=0){for(let j=0;j<n;j++)this.put(k,'bf',o)},turn(p=0){act(()=>{G.mine=0;G.stack=[];G.tasks=[{t:'turn',p}]})},go(){go()},act(f){act(f)},
hat:(n,z='bf',p=0)=>G.players[p][z].filter(i=>card(i).n===n).length,pow:n=>{const i=all().find(i=>card(i).n===n);return i&&pow(i)+'/'+tou(i)}};
`;
writeFileSync(join(OUT, 'test.html'), H + ui + data + replaceAll(js, END, T + END));

// release file with the version number in its name, and the website
copyFileSync(join(OUT, 'Commander-Playtester.html'), join(OUT, `Commander-Playtester_v${VN}.html`));
copyFileSync(join(OUT, 'Commander-Playtester.html'), join(ROOT, 'docs', 'index.html'));
console.log(VT);
