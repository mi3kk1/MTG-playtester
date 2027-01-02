// Source order is part of the engine contract. The browser, Bun host and
// CommonJS tests consume the same generated engine.js, including the AI.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { Script } = require('node:vm');
const parts = Object.freeze([
  'cards', 'decklists', 'views', 'copy-text', 'state',
  'anthems', 'conditions', 'characteristics', 'values', 'counters',
  'mana', 'casting-costs', 'graveyard-casting', 'replacements', 'zones', 'facedown', 'soulbond', 'ability-copies', 'entry-costs', 'card-names', 'player-turn', 'phasing', 'control', 'attaching', 'worn', 'roles', 'checkpoints',
  'tokens', 'evaluation', 'targeting', 'effects', 'damage', 'reveal', 'library-look', 'search', 'searching', 'chance', 'shared-choices', 'suspend', 'exile-links', 'token-copies', 'becoming', 'card-picks', 'colors', 'free-casting', 'spell-copies', 'graveyard-returns', 'hand-effects', 'replacing', 'cast-ways', 'counter-moves',
  'triggers', 'payments', 'keyword-costs', 'variable-costs', 'extended-effects', 'turn-triggers', 'lasting-effects', 'stack', 'actions',
  'combat', 'combat-rules', 'ai', 'turns', 'priority', 'advance',
  'exports',
]);
const root = path.dirname(__dirname);
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n?/g, '\n');
const marker = '/*GENERATED_SPLIT_SECOND*/';

// Instants and sorceries whose card from a graveyard (g), copied token (p, populate) or untapped permanent (u) is
// chosen while they resolve: their printed text doesn't call it a target.
function untargeted(load) {
  const text = JSON.parse(load('ora.json')), R = {};
  for (const line of load('raw.txt').split('\n')) {
    const [name, , type] = line.split('\t'), full = text[name]?.[0] ?? text[name.replace(/^>/, '')]?.[0];
    if (!full || !/Instant|Sorcery/.test(type)) continue;
    const s = full.replace(/\\n/g, '\n');
    const k = (/\b(return|put|choose)s?\b[^.•\n]*\b(from|in)\b[^.•\n]*\bgraveyards?\b/i.test(s) &&
        !/target[^.•\n]*(cards?|graveyard)|graveyard[^.•\n]*target/i.test(s) ? 'g' : '') +
      (/\bpopulate\b/i.test(s) ? 'p' : '') +
      (/\buntap (up to|a|an|all|one|two|three)\b/i.test(s) && !/\buntap[^.•\n]*target/i.test(s) ? 'u' : '') +
      (/\breturn (a|an|another) [^.•\n]*\byou control to (its|their) owner's hand/i.test(s) ? 'k' : '');
    if (k) R[name.replace(/^>/, '')] = k;
  }
  return Object.fromEntries(Object.entries(R).sort(([a], [b]) => (a < b ? -1 : 1)));
}

function assemble(load = read) {
  const sources = parts.map(name => {
    const file = name === 'ai' ? 'ai.js' : 'engine/' + name + '.js';
    const source = load(file);
    if (!source.trim()) throw new Error('Empty engine part: ' + file);
    if (name === 'ai') return '/*AI-START*/\n' + source.replace(/\n?$/, '\n') + '/*AI-END*/\n';
    if (name !== 'casting-costs') return source;
    if (source.split(marker).length !== 2) throw new Error(file + ': expected one ' + marker);
    const split = Object.entries(JSON.parse(load('ora.json')))
      .filter(([, fields]) => /^split second\b/im.test(fields[0]))
      .map(([name]) => name).sort();
    return source.replace(marker, () => 'const splitSecondCards = new Set(' + JSON.stringify(split) + ');\nconst untargetedChoices = ' + JSON.stringify(untargeted(load)) + ';');
  });
  const result = sources.map(s => s.endsWith('\n') ? s : s + '\n').join('');
  const entry = 'if(typeof module';
  if (result.split(entry).length !== 2 || !sources.at(-1).startsWith(entry))
    throw new Error('Only exports.js may introduce the CommonJS boundary');
  new Script(result, { filename: 'engine.js' });
  return result;
}

function build(check = false) {
  const output = assemble();
  const file = path.join(root, 'engine.js');
  if (fs.existsSync(file) && read('engine.js') === output) return;
  if (check) throw new Error('Stale src/engine.js. Run node src/engine/build.cjs');
  fs.writeFileSync(file, output);
}

module.exports = { parts, assemble, build };
if (require.main === module) build(process.argv.includes('--check'));
