// The language of the adventure: German or English. The source is written in English; build.mjs puts tr() around every text that has a German version (tools/i18n.cjs, src/de/*.json).
// Pictures of cards stay in English. The text beside them comes in German from Scryfall, where a German printing exists.
const LANG = (() => { const l = LS.get('sh.lang', null); return l === 'de' || l === 'en' ? l : /^de\b/i.test(typeof navigator === 'undefined' ? '' : navigator.language || '') ? 'de' : 'en'; })();
const DE = LANG === 'de';
// {0} is a value, {0^} the same with a capital, {0#Karte|Karten} one of two words, depending on whether the value is 1
const tr = (key, v) => {
  const s = DE ? GERMAN[key] ?? key : key.replace(/^@\w+:/, '');
  return v ? s.replace(/\{(\d+)(?:(\^)|#([^|}]*)\|([^}]*))?\}/g, (m, i, up, one, many, at) => {
    let x = v[i];
    if (one !== undefined) return String(x).replace(/<[^>]*>/g, '').trim() === '1' ? one : many;
    x = String(x);
    if (up) return x.charAt(0).toUpperCase() + x.slice(1);
    // "Die Kor von Sejiri" in the middle of a sentence
    return DE && /[\p{L},] $/u.test(s.slice(0, at)) ? x.replace(/^(Der|Die|Das) /, q => q.toLowerCase()) : x;
  }) : s;
};
// names in their first language, for everything that is looked up by name
const ORIG = Object.fromEntries(['Urabrask’s envoy', 'Ilva of the Coast', 'Mina and Denn', 'Halana and Alena'].map(n => [tr(n), n]));

// ---------- the switch ----------
// The texts are read once when the page starts. So the page starts again, and goes back to where it was.
const langSwitch = () => `<div class="sg zlang" role="group" aria-label="Sprache / Language">${[['de', 'Deutsch'], ['en', 'English']].map(([l, t]) => btn('lang', t, `data-i="${l}" lang="${l}" aria-pressed="${LANG === l}"`, LANG === l ? 'on' : '')).join('')}</div>`;
// texts that a journey has stored (blessings, the chronicle) change with the language, as far as they are whole sentences without names in them
function storedTexts(o) {
  const M = new Map();
  for (const k in GERMAN) if (!/\{\d/.test(k)) { const en = k.replace(/^@\w+:/, ''); if (DE) M.set(en, GERMAN[k]); else M.set(GERMAN[k], en); }
  const go = x => { for (const k in x) { if (x[k] && typeof x[k] === 'object') go(x[k]); else if (typeof x[k] === 'string' && /\s/.test(x[k]) && M.has(x[k]) && !find(x[k])) x[k] = M.get(x[k]); } };
  go(o);
}
function langReady() {
  document.documentElement.lang = LANG;
  D.lang = d => {
    if (d.i === LANG) return;
    save();
    LS.set('sh.lang', d.i);
    LS.set('sh.back', SV ? 2 : 1);
    location.reload();
  };
  const cont = D.cont;
  D.cont = function (...a) { const was = saved()?.lang || 'en', r = cont.apply(this, a); if (SV && was !== LANG) { storedTexts(SV.bless); storedTexts(SV.log); storedTexts(SV.quests); SV.lang = LANG; save(); } return r; };
  // their figures were found by the first name
  for (const s of STORIES) for (const c of s.ch || []) if (c.who) c.who[0] = tr(c.who[0]);
  for (const k in FATES) for (const f of FATES[k]) if (Array.isArray(f.who)) f.who[0] = tr(f.who[0]);
  const back = LS.get('sh.back', 0);
  LS.del('sh.back');
  // the cards have to be unpacked first: the main menu is there when they are
  const again = n => setTimeout(() => {
    if (MODE || n > 600) return;
    if (U.view !== 'home' || !$('.mgrid')) return again(n + 1);
    enterMode();
    if (back === 2 && saved()?.v === 1) D.cont();
  }, 50);
  if (back) again(0);
  if (!DE) return;
  const info = cinfo;
  cinfo = function (i, o) { return MODE ? inGerman(info(i, o), card(i).n) : info(i, o); };
}

// ---------- German card texts ----------
// name: [name, type, text], or 0 where no German printing with a text exists
const DECARD = DE ? LS.get('sh.cardsde', {}) || {} : {}, deWant = new Set();
let deBusy = 0;
const BASICS = { Plains: ['Ebene', 'W'], Island: ['Insel', 'U'], Swamp: ['Sumpf', 'B'], Mountain: ['Gebirge', 'R'], Forest: ['Wald', 'G'] };
const deCard = n => {
  const k = find(n)?.n;
  if (!DE || !k) return null;
  if (Object.hasOwn(BASICS, k)) return [BASICS[k][0], `Standardland — ${BASICS[k][0]}`, `{T}: Erzeuge {${BASICS[k][1]}}.`];
  if (!Object.hasOwn(DECARD, k)) { deWant.add(k); deFetch(); }
  return DECARD[k] || null;
};
function deRead(c) {
  const F = c.card_faces?.length ? c.card_faces : [c];
  if (!F.every(f => f.printed_name || c.printed_name) || !F.every(f => f.printed_text || !f.oracle_text)) return null;
  // some printings are marked as German and carry the English text
  if (F.every(f => (f.printed_name || c.printed_name) === f.name && (f.printed_text || '') === (f.oracle_text || ''))) return null;
  return [F.map(f => f.printed_name || c.printed_name).join(' // '), F.map(f => f.printed_type_line || c.printed_type_line || '').filter(Boolean).join(' // '), F.map(f => f.printed_text || '').join('\n')];
}
async function deFetch() {
  if (deBusy || qst.sf === 'aus') return;
  deBusy = 1;
  try {
    await pause(60);
    let one = 0;
    while (deWant.size) {
      let again = 0;
      // the last ones asked for are the ones on the screen
      const L = [...deWant].reverse().slice(0, one ? 1 : 6);
      const r = await sfApi(`search?unique=prints&order=released&q=${encodeURIComponent(`lang:de (${L.map(n => `!"${n.split(' // ')[0]}"`).join(' or ')})`)}`);
      if (!r.ok && r.status !== 404) break;
      const j = r.ok ? await r.json() : {}, got = j.data || [];
      for (const n of L) {
        const T = got.filter(c => c.lang === 'de' && (c.name === n || c.name.split(' // ')[0] === n.split(' // ')[0])).map(deRead).filter(Boolean);
        // more printings than one answer holds: this card gets a question of its own
        if (!T.length && j.has_more && !one) { again = 1; continue; }
        DECARD[n] = T.find(t => t[1]) || T[0] || 0;
        deWant.delete(n);
      }
      one = again;
      const K = Object.keys(DECARD);
      for (const k of K.slice(0, Math.max(0, K.length - 2000))) delete DECARD[k];
      LS.set('sh.cardsde', DECARD);
      deShow(L);
    }
  } catch {}
  deBusy = 0;
}
// the box that is open right now gets its German text as soon as it is there
function deShow(L) {
  if (!MODE) return;
  const e = $('#shv'), z = e?.className && e.querySelector('.zds'), c = z && find(e.dataset.n);
  if (c && L.includes(c.n)) z.innerHTML = cardText(e.dataset.n, c);
  for (const h of document.querySelectorAll('#hov,#tpin,.full')) {
    const x = h.querySelector('.cx'), n = x?.querySelector('h2')?.textContent; // still the English name
    if (!L.includes(n)) continue;
    x.outerHTML = inGerman(x.outerHTML, n);
    fitInfo(h);
  }
}
const deLines = t => t[2].split('\n').filter(Boolean).map(x => esc(x).replace(/\{([^{}]{1,5})\}/g, (m, q) => `<i class="pip${/^[WUBRG]$/.test(q) ? ' p' + q : ''}" style="font-style:normal">${q === 'T' ? '↷' : q}</i>`));
function cardText(n, c) {
  const t = deCard(n);
  return t ? `<h3 class="zdn">${esc(t[0])}</h3>${t[1] ? `<p class="dim">${esc(t[1])}</p>` : ''}${deLines(t).map(x => `<p>${x}</p>`).join('')}` : descr(c).slice(0, 7).map(t => `<p>${esc(t)}</p>`).join('');
}
// the box of the table: name, type and text of the card; what the program notes about it stays as it is
function inGerman(html, n) {
  const t = deCard(n);
  if (!t) return html;
  const b = document.createElement('div');
  b.innerHTML = html;
  const h = b.querySelector('.cxb h2'), y = h?.nextElementSibling?.querySelector('span:last-child'), g = b.querySelector('.cxg'), S = [...b.querySelectorAll('.cxs.does')];
  if (!h || !g || h.lang === 'de') return html;
  h.lang = 'de';
  h.textContent = t[0];
  if (y && t[1]) y.textContent = t[1];
  const own = b.querySelector('.cxb header .dim');
  if (own) own.textContent = own.textContent.replace(/^Yours\b/, 'Gehört dir').replace(/, (on the battlefield|in hand|in the graveyard|in exile|in the command zone|in the library)$/, (m, q) => ', ' + { 'on the battlefield': 'im Spiel', 'in hand': 'auf der Hand', 'in the graveyard': 'im Friedhof', 'in exile': 'im Exil', 'in the command zone': 'in der Kommandozone', 'in the library': 'in der Bibliothek' }[q]);
  const s = document.createElement('section');
  s.className = 'cxs does';
  s.innerHTML = `<h3>Kartentext</h3><ul>${deLines(t).map(x => `<li>${x}</li>`).join('') || '<li>Kein Text.</li>'}</ul>`;
  g.insertBefore(s, S[0] || g.querySelector('.cxs:not(.now)'));
  for (const x of S) x.remove();
  for (const x of g.querySelectorAll('.cxs > h3')) x.textContent = { 'Right now': 'Gerade jetzt', 'What happened': 'Was geschah' }[x.textContent] || x.textContent;
  return b.innerHTML;
}
