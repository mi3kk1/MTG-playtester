// Source order is part of the engine contract. The browser, Bun host and
// CommonJS tests consume the same generated engine.js, including the AI.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { Script } = require('node:vm');
const parts = Object.freeze([
  'cards', 'decklists', 'views', 'copy-text', 'state',
  'anthems', 'conditions', 'characteristics', 'values', 'counters',
  'mana', 'casting-costs', 'replacements', 'zones', 'control', 'checkpoints',
  'tokens', 'evaluation', 'targeting', 'effects', 'damage',
  'triggers', 'payments', 'extended-effects', 'stack', 'actions',
  'combat', 'ai', 'turns', 'priority', 'advance',
  'exports',
]);
const root = path.dirname(__dirname);
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n?/g, '\n');
const marker = '/*GENERATED_SPLIT_SECOND*/';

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
    return source.replace(marker, () => 'const splitSecondCards = new Set(' + JSON.stringify(split) + ');');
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
