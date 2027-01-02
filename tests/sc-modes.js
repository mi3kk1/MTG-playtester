// Modal spells: the modes match the card text ("You draw two cards and you lose 2 life" is one mode, not two)
const E=require('../src/engine.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let gut=0,bad=0;const A=(n,c,x='')=>{if(!c){bad++;console.log('FAIL',n,x)}else gut++};
const modes=n=>{const R=[];for(const f of E.find(n).fx)if(f.tr==='S'){if(f.m===1)R.push([f.op]);else if(f.m===2)R.at(-1)?.push(f.op)}return R.map(m=>m.join('+'))};
A('Abzan Charm: three modes, draw and lose life together',JSON.stringify(modes('Abzan Charm'))==='["K","D+L","P"]',modes('Abzan Charm'));
A('Sultai Charm: draw then discard is one mode',JSON.stringify(modes('Sultai Charm'))==='["K","K","D+Q"]',modes('Sultai Charm'));
A('Sultai Charm keeps the artifact or enchantment filter',E.find('Sultai Charm').fx.some(f=>f.op==='K'&&f.a[4]==='Artifact/Enchantment'));
A('Collective Brutality: drain is one mode',modes('Collective Brutality').length===3&&modes('Collective Brutality')[2]==='L+H',modes('Collective Brutality'));
// a modal spell whose modes the data gets wrong is not automatic: the player is told instead of getting wrong modes
A('Gruul Charm has all three modes',!E.find('Gruul Charm').un&&new Set(E.find('Gruul Charm').fx.filter(f=>f.tr==='S'&&f.m).map(f=>f.op)).size===3);
{const c=E.find('Cryptic Command');A('Cryptic Command (checked by hand): all four modes, automatic',c.fx.filter(f=>f.m===1).length===4&&!(c.un>0)&&c.fx.some(f=>f.op==='tpo'))}
{const c=E.find('Sublime Epiphany');A('Sublime Epiphany: five modes, one counters an ability',c.fx.filter(f=>f.m===1).length===5&&c.fx.some(f=>f.m===1&&f.op==='C'&&f.a[0]==='-+at'))}
console.log(`${gut} ok, ${bad} failed`);
