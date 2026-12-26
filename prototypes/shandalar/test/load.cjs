// The story data for tests that run in Node
const fs = require('fs'), S = __dirname + '/../src/';
module.exports = new Function(['foes.js', 'stories.js'].map(f => fs.readFileSync(S + f, 'utf8').split('if (typeof module')[0]).join('\n') + ';return { STORIES, DECKTIER, LIFE }')();
