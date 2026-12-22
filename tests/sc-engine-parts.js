// Fail early when a source fragment is missing or a generated copy drifted.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Script } = require('node:vm');
const { parts, assemble } = require('../src/engine/build.cjs');
const root = path.resolve(__dirname, '../src');
const read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n?/g, '\n');
const files = fs.readdirSync(path.join(root, 'engine')).filter(f => f.endsWith('.js')).sort();
assert.deepEqual(parts.filter(k => k !== 'ai').map(k => k+'.js').sort(), files);
assert.equal(parts.filter(k => k === 'ai').length, 1);
for (const f of files) new Script(read('engine/'+f), {filename:f});
const source = assemble();
assert.ok(source === read('engine.js'), 'Rebuild src/engine.js before running tests');
assert.throws(() => assemble(f => f === 'engine/priority.js' ? '' : read(f)), /priority/);
assert.throws(() => assemble(f => f === 'engine/casting-costs.js' ? 'void 0;' : read(f)), /SPLIT_SECOND/);
const A = require('../src/engine.js');
for (const k of ['newGame','apply','sba','advance','resolve','pow','tou','has','cast'])
  assert.equal(typeof A[k], 'function', k);
console.log('ok engine manifest, syntax, artifact and public entry points');
