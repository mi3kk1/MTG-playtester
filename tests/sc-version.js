// Every version has an entry in CHANGELOG.md, and the newest entry is the version of the page.
const { readFileSync } = require('fs'), { join } = require('path');
const read = f => readFileSync(join(__dirname, '..', f), 'utf8');
const [number, date] = read('src/VERSION').trim().split(/\s+/);
const newest = read('CHANGELOG.md').match(/^## (\d+\.\d+) \((\d{4}-\d\d-\d\d)\)$/m);
const ok = newest?.[1] === number && newest[2] === date;
if (!ok) console.log(`FAIL src/VERSION says ${number} ${date}, the newest entry in CHANGELOG.md ${newest?.slice(1).join(' ')}`);
console.log(`ok ${+ok} failed ${+!ok}`);
process.exitCode = ok ? 0 : 1;
