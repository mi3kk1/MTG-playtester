// Languages: finds the readable texts in the source and, while building, puts a call of tr() around each one that has a German version.
// The source itself stays English and does not know about any of this.
// A text is a string, or a stretch of text between two tags of a template. ${...} becomes {0}, {1} … inside it; the German text may move them around.
// A key "@boons:and" counts only in boons.js; it is for short words that are plain data elsewhere.
//   node tools/i18n.cjs list         every text that has no German version yet, by file (also: list FILE)
//   node tools/i18n.cjs check        texts without German, German texts that no longer fit, placeholders that don't match
const { parse } = require('./vendor/acorn.cjs'), fs = require('fs'), { join } = require('path');
const SRC = join(__dirname, '..', 'src');
const FILES = ['cards', 'foes', 'stories', 'boons', 'gear', 'hero', 'atlas', 'world', 'more', 'vaults', 'walkers', 'factions', 'phases', 'fates', 'signs', 'lore', 'camp', 'echo', 'deep', 'ink', 'rules', 'lead', 'home', 'oaths', 'yarns', 'game'];
// values of these keys are card names, creature types, colours and the like: never translated
const DATA = new Set(['cmd', 'tribe', 'tribes', 'k', 'fig', 'pw', 'aid', 'arm', 'hat', 'hair', 'body', 'cape', 'skin', 'trim', 'dark', 'belly', 'wing', 'plate', 'id', 'kind', 'if', 'per', 'card', 'cards', 'tok', 'skip', 'only', 'not', 'army', 'ci', 'c', 'look', 'theme', 'land', 'hand', 'laws', 'relics', 'arms', 'style', 's0', 'wind', 'tint', 'dark', 'g', 'w', 'fs', 'type', 'learn', 'mem', 'brew', 'on', 'any', 'gave']);
// the same for arguments: these positions of these helpers are data, the rest is text
const ARGS = { F_: [0, 2, 3, 4, 5, 6], K_: [1, 2, 3, 4, 5, 6], FI_: [2, 4] };
const PLAIN = new Set(['L_', 'find', 'foeOf', 'fx', 'bon', 'perk', 'has', 'gain', 'owned', 'get', 'set', 'del', 'querySelector', 'querySelectorAll', 'getElementById', 'createElement', 'addEventListener', 'startsWith', 'endsWith', 'includes', 'split', 'PASSER', 'R', 'q', 'tr']);
const SHOWN = new Set(['Sworn', 'Friendly', 'Hostile', 'Wary', 'Neutral', 'Urabrask’s envoy', 'Ilva of the Coast', 'Mina and Denn', 'Halana and Alena']);
// words that are looked up in the program: they stay English there and are translated where they are shown
const PATCH = {
  stories: [["seal: 'cryptolith', seals: 'cryptoliths'", "seal: tr('@w:cryptolith'), seals: tr('@w:cryptoliths')"]],
  boons: [["return [!L.length, L.length", "L.forEach((t, i) => { L[i] = tr('@w:' + t); }); return [!L.length, L.length"]],
  factions: [['${t}: ${s.toLowerCase()}. ', '${t}: ${tr(s).toLowerCase()}. '], ['<b>${faction(s.c)}: ${standing(s.c)}</b>', '<b>${faction(s.c)}: ${tr(standing(s.c))}</b>'], ['<small>${standing(c)} (', '<small>${tr(standing(c))} (']],
  game: [['const save = () => SV && LS.set(KEY(), SV);', 'const save = () => SV && ((SV.lang ??= LANG), LS.set(KEY(), SV));'], ["|| t === 'Lands' ?", "|| t === tr('Lands') ?"], ['const artist = w => CARDOF[w]', 'const artist = w => CARDOF[ORIG[w] || w]'],
    ["${descr(c).slice(0, 7).map(t => `<p>${esc(t)}</p>`).join('')}", '${cardText(n, c)}'],
    ["${btn('sound', 'Sound')}${btn('exit'", "${langSwitch()}${btn('sound', 'Sound')}${btn('exit'"], ["${btn('export', 'Save", "${SV?.duel ? '' : langSwitch()}${btn('export', 'Save"],
    ['\nreturn { ', '\nlangReady();\nreturn { LANG, tr, ']]
};
const callee = n => (n.callee.type === 'Identifier' ? n.callee.name : n.callee.type === 'MemberExpression' ? (n.callee.object.name === 'L_' ? 'L_' : n.callee.property.name) : '');
const isData = (n, k, x, i, up) => {
  if (n.type === 'CallExpression' && k === 'arguments') { const f = callee(n); return PLAIN.has(f) || (Object.hasOwn(ARGS, f) && ARGS[f].includes(i)); }
  // [commander, creature types, words, colours]
  if (n.type === 'ArrayExpression' && up === 'starter') return i !== 2;
  return false;
};
const TAG = /<(?!\/?(?:b|i|em|strong|br|kbd)\b[^<>]*>)\/?[a-z][^<>]*>/gi, ATTR = /\b(?:title|aria-label|placeholder|alt|data-tip)="([^"]*)"/g;
const readable = s => !/^(?:#[0-9a-f]+|rgba.*|[WUBRGX]+|\{[^{}]*~.*|\.\/.*)$/i.test(s) && /\p{L}{2}/u.test(s.replace(/\{\d+\}|<[^>]*>|&\w+;/g, ' '));
// cuts a text with placeholders into plain pieces and readable pieces: [start, end]
function pieces(s) {
  const out = [], add = (a, b) => { while (a < b && /\s/.test(s[a])) a++; while (b > a && /\s/.test(s[b - 1])) b--; if (readable(s.slice(a, b))) out.push([a, b]); };
  let at = 0;
  for (const m of s.matchAll(TAG)) {
    add(at, m.index);
    for (const q of m[0].matchAll(ATTR)) { const a = m.index + q.index + q[0].indexOf('"') + 1; add(a, a + q[1].length); }
    at = m.index + m[0].length;
  }
  add(at, s.length);
  return out;
}
const kids = n => Object.entries(n).filter(([k, v]) => v && typeof v === 'object' && k !== 'loc').flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).filter(x => x && x.type).map((x, i) => [k, x, i]));
// visit(text, node, values) is asked for the new source of a piece, or null
function rewrite(src, de, seen, file = '') {
  const own = key => (de && Object.hasOwn(de, `@${file}:${key}`) ? `@${file}:${key}` : key);
  const go = (n, data, up) => {
    let out = [], res = null;
    if (n.type === 'Literal' && typeof n.value === 'string') res = data ? null : text(n, n.value, []);
    else if (n.type === 'TemplateLiteral') res = text(n, n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `{${i}}` : '')).join(''), n.expressions.map(e => go(e, 0)), data, up);
    if (res != null) return res;
    for (const [k, x, i] of kids(n)) {
      if ((n.type === 'Property' || n.type === 'MemberExpression' || n.type === 'MethodDefinition') && (k === 'key' || k === 'property') && !n.computed) continue;
      if (n.type === 'Property' && k === 'key') continue;
      const name = n.type === 'Property' && !n.computed && (n.key.name || n.key.value);
      const d = data || isData(n, k, x, i, up) || (k === 'value' && DATA.has(name) && x.type !== 'ObjectExpression' && x.type !== 'ArrowFunctionExpression' && x.type !== 'ConditionalExpression') || (n.type === 'BinaryExpression' && x.type === 'Literal' && /==/.test(n.operator)) || (n.type === 'SwitchCase' && k === 'test');
      const r = go(x, d, name || (n.type === 'VariableDeclarator' && (n.id.name || '').toLowerCase()) || (up === 'starters' ? 'starter' : ''));
      if (r !== src.slice(x.start, x.end)) out.push([x.start, x.end, r]);
    }
    let s = '', at = n.start;
    for (const [a, b, r] of out.sort((p, q) => p[0] - q[0])) { s += src.slice(at, a) + r; at = b; }
    return s + src.slice(at, n.end);
  };
  function text(n, s, ex, data, up) {
    if (data) return '`' + n.quasis.map((q, i) => q.value.raw + (i < ex.length ? '${' + ex[i] + '}' : '')).join('') + '`';
    const raw = n.type === 'TemplateLiteral', P = pieces(s).filter(([a, b]) => { const key = s.slice(a, b); seen?.(key, n, src, up); return de && Object.hasOwn(de, own(key)) && !SHOWN.has(key); });
    const fill = q => q.replace(/[`\\]|\$\{/g, '\\$&').replace(/\{(\d+)\}/g, (m, i) => (i < ex.length ? '${' + ex[i] + '}' : m));
    if (!P.length) return raw ? '`' + fill(s) + '`' : null;
    const call = key => { const used = [...key.matchAll(/\{(\d+)\}/g)].map(m => +m[1]); return `tr(${JSON.stringify(own(key))}${used.length ? `,{${used.map(i => `${i}:${ex[i]}`)}}` : ''})`; };
    if (P.length === 1 && P[0][0] === 0 && P[0][1] === s.length) return call(s);
    let o = '', at = 0;
    for (const [a, b] of P) { o += fill(s.slice(at, a)) + '${' + call(s.slice(a, b)) + '}'; at = b; }
    return '`' + o + fill(s.slice(at)) + '`';
  }
  const wrap = src, ast = parse(wrap, { ecmaVersion: 'latest', allowReturnOutsideFunction: true });
  ast.start = 0; ast.end = src.length;
  return go(ast, 0);
}
const cut = f => {
  let s = fs.readFileSync(join(SRC, f + '.js'), 'utf8').split("if (typeof module !== 'undefined')")[0];
  for (const [a, b] of PATCH[f] || []) { if (s.split(a).length !== 2) throw new Error(`Languages: ${f}.js has changed, this passage is there ${s.split(a).length - 1} times: ${a}`); s = s.replace(a, () => b); }
  return s;
};
const localized = f => (FILES.includes(f) ? rewrite(cut(f), german(), null, f) : cut(f));
function german() {
  const D = {}, dir = join(SRC, 'de');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) Object.assign(D, JSON.parse(fs.readFileSync(join(dir, f), 'utf8')));
  return D;
}
module.exports = { localized, rewrite, german, FILES, cut };
if (require.main === module) {
  const [, , what, only] = process.argv, D = german(), used = new Set(); let n = 0;
  for (const f of FILES) {
    if ((only && only !== f) || !fs.existsSync(join(SRC, f + '.js'))) continue;
    const L = new Map();
    rewrite(cut(f), null, (k, node, src, up) => { used.add(k); used.add(`@${f}:${k}`); if (!Object.hasOwn(D, k) && !Object.hasOwn(D, `@${f}:${k}`) && !L.has(k)) L.set(k, src.slice(Math.max(0, node.start - 25), node.start).replace(/\s+/g, ' ')); });
    n += L.size;
    if (what === 'list') for (const [k, v] of L) console.log(JSON.stringify([f, k, v]));
    else console.log(f, L.size, 'without German,', [...L.keys()].join('').length, 'characters');
  }
  if (what === 'check' && !only) {
    const ph = s => [...s.matchAll(/\{(\d+)/g)].map(m => m[1]);
    for (const k in D) { if (k.startsWith('@w:')) continue; if (!used.has(k)) console.log('no longer used:', k); else if (ph(D[k]).some(i => !ph(k).includes(i))) console.log('placeholders differ:', k, '->', D[k]); }
  }
}
