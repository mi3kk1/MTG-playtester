// Playwright, wherever it is installed, and the folder of the engine: the repository itself, or a copy in engine/ beside this folder
const fs = require('fs'), path = require('path');
const load = () => { for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) try { return require(p); } catch {} throw new Error('Playwright is missing: npm install -g playwright && npx playwright install chromium (then set NODE_PATH=$(npm root -g))'); };
fs.mkdirSync('/tmp/shandalar/shots', { recursive: true });
const own = path.join(__dirname, '../engine');
module.exports = { get chromium() { return load().chromium; }, ENGINE: fs.existsSync(own) ? own : path.join(__dirname, '../../..') };
