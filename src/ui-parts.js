// The interface is one script: ui.js holds markers, each replaced by a file of src/. Used by tools/build.mjs and
// server/game.mjs, so the built page and the server's copy of the game always have the same code in the same order.
// Every file shares one scope: a new top-level name must not exist in any other part.
// The order matters: comments in some files mention later markers. Parts that were cut out of ui.js begin with a one-line comment, which is dropped again here.
const PARTS = [
  ['/*CARDTEXT*/', 'ui-cardtext.js', 1],
  ['/*SETUP*/', 'ui-setup.js', 1],
  ['/*BOARD*/', 'ui-board.js', 1],
  ['/*ACTIONS*/', 'ui-actions.js', 1],
  ['/*FLOW*/', 'ui-flow.js', 1],
  ['/*COMMANDS*/', 'ui-commands.js', 1],
  ['/*ONLINE*/', 'ui-online.js', 1],
  ['/*OPERATOR*/', 'ui-operator.js', 1],
  ['/*DECKSYNC*/', 'ui-decksync.js', 1],
  ['/*LEARN*/', 'learn-ui.js'],
  ['/*PLUS*/', 'ui-plus.js'],
  ['/*MENU*/', 'ui-menu.js'],
  ['/*TABLE*/', 'ui-table.js'],
  ['/*PHONE*/', 'ui-phone.js'],
  ['/*SYNTH*/', 'sound-synth.js'],
  ['/*SOUND*/', 'ui-sound.js']
];
function assemble(text) {
  let ui = text('ui.js');
  for (const [mark, file, cut] of PARTS) {
    let t = text(file);
    if (cut) t = t.slice(t.indexOf('\n') + 1).replace(/\n$/, '');
    ui = ui.split(mark).join(t);
  }
  return ui;
}
if (typeof module !== 'undefined') module.exports = { PARTS, assemble };
