// Online games on the server: the rules engine, the computer opponents and the interface's game actions run here,
// one table per worker, so a long computer turn at one table does not hold up the others. See MULTIPLAYER.md.
//
// makeHost() evaluates src/engine.js, src/learn.js, src/decks.js, src/deckio.js, src/ui.js (with learn-ui.js, ui-plus.js, ui-menu.js, ui-table.js) and server/engine-host.js in
// one fresh scope, the same way the build puts them into the page, with a small stand-in for the browser. Every call
// gives an independent engine with its own G. createGame() runs one in a worker (game-worker.mjs).
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { ROOT } from './config.mjs';

const SRC = join(ROOT, 'src');
let code = null, cards = null;
function sources() {
  if (code) return;
  const text = f => readFileSync(join(SRC, f), 'utf8').replace(/\r\n?/g, '\n');
  const eng = text('engine.js').split('if(typeof module')[0] + text('learn.js');
  const dk = text('decks.js').split('if(typeof module')[0] + text('deckio.js').split('if(typeof module')[0];
  // the same insertions as tools/build.mjs
  let ui = text('ui.js');
  for (const [mark, f] of [['/*LEARN*/', 'learn-ui.js'], ['/*PLUS*/', 'ui-plus.js'], ['/*MENU*/', 'ui-menu.js'], ['/*TABLE*/', 'ui-table.js'], ['/*VERSION*/', null]]) ui = ui.split(mark).join(f ? text(f) : '');
  code = eng + dk + ui + '\nloadDB(CARDS_TXT);\n' + readFileSync(join(ROOT, 'server', 'engine-host.js'), 'utf8');
  cards = gunzipSync(readFileSync(join(SRC, 'cards.gz'))).toString('utf8').replace(/\r\n?/g, '\n');
}

// just enough of a browser for ui.js to load; nothing of it is ever drawn
function browser() {
  const el = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : el, apply: () => el, set: () => true });
  const any = o => new Proxy(o, { get: (t, k) => (k in t ? t[k] : el) }); // known fields, anything else is the stub
  const store = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
  const document = { querySelector: s => (s === '#app' ? el : null), querySelectorAll: () => [], addEventListener() {}, createElement: () => el, documentElement: any({ dataset: {} }), body: el, activeElement: null };
  return {
    document, window: {}, localStorage: store(), sessionStorage: store(),
    location: { protocol: 'file:', search: '', href: 'file:///', origin: '', pathname: '/' },
    matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, requestAnimationFrame() {},
    history: { replaceState() {} }, navigator: {}, alert() {}, confirm: () => false, fetch: () => Promise.reject(new Error('offline')),
  };
}

export function makeHost() {
  sources();
  const b = browser(), names = Object.keys(b);
  return new Function(...names, 'CARDS_TXT', code)(...names.map(k => b[k]), cards);
}

// One game in a worker. onViews({seq, views, over}) gets every seat's view after each change; views[seat] is a JSON
// string. pace: milliseconds between two visible steps while only computer opponents play (0 in tests).
export function createGame({ onViews, onError = () => {}, pace = 500 } = {}) {
  const w = new Worker(new URL('./game-worker.mjs', import.meta.url));
  w.onmessage = e => { const m = e.data; if (m.t === 'views') onViews(m); else if (m.t === 'error') onError(m); };
  w.onerror = e => onError({ seat: null, msg: e.message || 'The game stopped.' });
  w.postMessage({ t: 'init', pace });
  return {
    start: m => w.postMessage({ t: 'start', ...m }),
    act: (seat, n, a) => w.postMessage({ t: 'act', seat, n, a }),
    leave: seat => w.postMessage({ t: 'leave', seat }),
    away: seat => w.postMessage({ t: 'away', seat }),
    stop: () => w.terminate(),
  };
}
