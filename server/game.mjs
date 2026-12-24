// Online games on the server: the rules engine, the computer opponents and the interface's game actions run here,
// one table per worker, so a long computer turn at one table does not hold up the others. See MULTIPLAYER.md.
//
// makeHost() evaluates src/engine.js, src/learn.js, src/decks.js, src/deckio.js, src/ui.js (with every part listed in src/ui-parts.js) and server/engine-host.js in
// one fresh scope, the same way the build puts them into the page, with a small stand-in for the browser. Every call
// gives an independent engine with its own G. createGame() runs one in a worker (game-worker.mjs).
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { ROOT } from './config.mjs';
import { checkList } from './decks.mjs';

const SRC = join(ROOT, 'src');
let code = null, cards = null;
function sources() {
  if (code) return;
  const text = f => readFileSync(join(SRC, f), 'utf8').replace(/\r\n?/g, '\n');
  const eng = text('engine.js').split('if(typeof module')[0] + text('learn.js');
  const dk = text('decks.js').split('if(typeof module')[0] + text('deckio.js').split('if(typeof module')[0];
  // the same insertions as tools/build.mjs
  const ui = require(join(SRC, 'ui-parts.js')).assemble(text).split('/*VERSION*/').join('');
  code = eng + dk + ui + '\nloadDB(CARDS_TXT);\n' + ['operator.js', 'engine-host.js'].map(f => readFileSync(join(ROOT, 'server', f), 'utf8')).join('\n');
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

// The names of the cards in these decklists that the card data doesn't know. Only these go to the host's browser, which
// looks them up before the game starts, so it never sees the other players' lists. Uses the engine's own parseDeck with
// an index of the card names only (no rules), loaded once.
let deckNames = null;
function deckIndex() {
  if (deckNames) return deckNames;
  const E = require(join(SRC, 'engine.js'));
  const txt = gunzipSync(readFileSync(join(SRC, 'cards.gz'))).toString('utf8').split('\n===\n')[0];
  let front = null;
  for (const l of txt.split(/\r?\n/)) {
    const [name, , t = '', , ci = '', kw = ''] = l.split('\t'), n = name.replace(/^>/, ''), k = n && E.norm(n);
    if (!k) continue;
    // the name of a back face stands for the whole card, as in loadDB()
    if (name === n) front = { n, kw, ci, leg: t.includes('Legendary'), cr: t.includes('Creature') };
    if (!E.DB.has(k)) E.DB.set(k, front);
  }
  return deckNames = E;
}
export function unknownCards(texts) {
  const E = deckIndex(), out = new Set();
  for (const t of texts) try { for (const u of E.parseDeck(String(t || '')).unknown) out.add(u.n); } catch {}
  return [...out].slice(0, 400);
}
// The commanders of a decklist, for the pictures at the table: chosen the same way as when the game is dealt
// (engine-host.js). A commander the card data doesn't know yet keeps the name from the list; browsers look it up.
export function deckCommanders(text, c = null) {
  try {
    const E = deckIndex(), d = E.parseDeck(String(text || ''));
    if (c && d.can.includes(c)) return d.cmd[0] === c ? d.cmd.slice(0, 2) : [c];
    const listed = (checkList(text).cmd || []).map(n => E.find(n)?.n ?? n);
    return (listed.length ? listed : d.cmd).slice(0, 2);
  } catch { return []; }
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
    hold: on => w.postMessage({ t: 'hold', on }),
    host: seat => w.postMessage({ t: 'host', seat }),
    stop: () => w.terminate(),
  };
}
