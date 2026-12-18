// Decklists on the server, in the account database (server/accounts.mjs opens it).
//
// - Every account has its own decks: the server holds the master copy, the browser keeps a copy for the deck library
//   and the editor and sends a deck only when it was changed (src/ui-decksync.js). Each save raises `rev`; a save based
//   on an older rev is refused with the current deck, so two devices cannot silently overwrite each other.
// - Standard decks (user_id NULL) are the decks everybody can pick. They come from Archidekt; the admin adds and removes
//   them on the admin page. On the first start, when there are none, they are taken over once from the bundled
//   decks.json. /decks.json is built from them, in the format the page already reads.
// - Every list is checked here before it is stored: size limits, sections, quantities, at most two commanders, and the
//   Commander singleton rule (basic lands and cards that allow any number are exempt).

export const DECK_LIMITS = { text: 40_000, lines: 400, name: 60, cards: 250, perUser: 200, standard: 60 };

// cards that say "A deck can have any number of cards named …" (or a fixed higher number)
const ANY = new Set(['relentless rats', 'rat colony', 'shadowborn apostle', 'persistent petitioners', "dragon's approach", 'slime against humanity',
  'hare apparent', 'templar knight', 'tempest hawk', 'cid, timeless artificer', 'flame burst', 'once more with feeling']);
const MAX = new Map([['seven dwarves', 7], ['nazgûl', 9], ['nazgul', 9]]);
const BASIC = /^(snow-covered )?(plains|island|swamp|mountain|forest|wastes)$/;

// the name of a card in a list line, as parseDeck() in src/engine.js reads it (set codes and tags removed)
export const cardName = s => s.replace(/\*[^*]*\*/g, '').replace(/\^.*$/, '').replace(/\[[^\]]*\]/g, '').replace(/\s+#.*$/, '')
  .replace(/\s+\([A-Za-z0-9]{2,8}\)(\s+[\w★-]+)?\s*$/, '').trim();

// Reads a decklist like parseDeck() in src/engine.js, without the card data.
// Returns { cmd: [names], cards: [[name, n]], n } or { error }.
export function checkList(text) {
  if (typeof text !== 'string') return { error: 'The decklist is missing.' };
  if (text.length > DECK_LIMITS.text) return { error: 'The decklist is too long.' };
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length > DECK_LIMITS.lines) return { error: `A decklist can have at most ${DECK_LIMITS.lines} lines.` };
  let sec = 'main', n = 0;
  const cmd = [], count = new Map(), shown = new Map();
  for (const l of lines) {
    if (/[\u0000-\u0008\u000b-\u001f\u007f]/.test(l)) return { error: 'The decklist contains control characters.' };
    const h = l.replace(/^[/#\s]+/, '').replace(/[:\s]*(\(\d+\))?[:\s]*$/, '').toLowerCase();
    if (/^(commander|kommandeur|commanders)$/.test(h)) { sec = 'cmd'; continue; }
    if (/^(sideboard|maybeboard|considering|tokens?)$/.test(h)) { sec = 'skip'; continue; }
    if (/^(deck|main|mainboard|creatures?|lands?|instants?|sorcer(y|ies)|artifacts?|enchantments?|planeswalkers?|kreaturen|länder|about|name .*|spontanzauber|hexereien|artefakte|verzauberungen|battles?|ramp|draw|removal)$/.test(h)) { sec = 'main'; continue; }
    if (/^(\/\/|#)/.test(l) || /^SB:/i.test(l) || sec === 'skip') continue;
    const m = l.match(/^(?:(\d+)\s*x?\s+)?(.+)$/i);
    const q = +(m[1] || 1), raw = m[2];
    if (!Number.isInteger(q) || q < 1 || q > 99) return { error: `Quantity out of range: ${l.slice(0, 60)}` };
    const name = cardName(raw);
    if (!name || name.length > 150) return { error: `Not a card name: ${l.slice(0, 60)}` };
    if (sec === 'cmd' || /\*CMDR\*|\[Commander/i.test(raw)) { if (q !== 1) return { error: 'A commander appears once.' }; cmd.push(name); }
    const k = name.normalize('NFC').toLowerCase();
    count.set(k, (count.get(k) || 0) + q); if (!shown.has(k)) shown.set(k, name);
    n += q;
  }
  if (n > DECK_LIMITS.cards) return { error: `A deck can have at most ${DECK_LIMITS.cards} cards.` };
  if (cmd.length > 2) return { error: 'A deck can have at most two commanders.' };
  const over = [...count].filter(([k, q]) => q > (BASIC.test(k) || ANY.has(k) ? Infinity : MAX.get(k) ?? 1)).map(([k, q]) => `${q}× ${shown.get(k)}`);
  if (over.length) return { error: `Commander decks have one copy of each card (basic lands excepted): ${over.slice(0, 5).join(', ')}${over.length > 5 ? ' …' : ''}` };
  return { cmd, n };
}

const cleanText = (v, max) => (typeof v === 'string' ? v.normalize('NFC').replace(/[\p{C}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const cleanSource = v => { const s = typeof v === 'string' ? v.trim() : ''; return /^https:\/\/(www\.)?(archidekt|moxfield)\.com\/decks\/[\w-]{1,40}(\/[\w%.-]{0,120})?$/.test(s) ? s : ''; };

const SCHEMA = `
CREATE TABLE IF NOT EXISTS decks (
  id INTEGER PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  commander TEXT,
  list TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  archidekt INTEGER,
  grp INTEGER NOT NULL DEFAULT 0,
  cards INTEGER NOT NULL DEFAULT 0,
  rev INTEGER NOT NULL DEFAULT 1,
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS decks_user ON decks(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS decks_standard ON decks(archidekt) WHERE user_id IS NULL;
`;

export function openDecks(db, { now = Date.now, log = () => {} } = {}) {
  db.exec(SCHEMA);
  const pub = d => ({ id: d.id, name: d.name, c: d.commander, t: d.list, src: d.source, rev: d.rev, n: d.cards, updated: d.updated });
  const mine = db.query('SELECT * FROM decks WHERE user_id = ? ORDER BY name COLLATE NOCASE');
  const one = db.query('SELECT * FROM decks WHERE id = ? AND user_id = ?');
  const standard = db.query('SELECT * FROM decks WHERE user_id IS NULL ORDER BY grp, name COLLATE NOCASE');
  const iso = t => new Date(t).toISOString();

  return {
    list: uid => mine.all(uid).map(pub),

    // a new deck (no id) or a change to one of the user's decks. Returns { deck } or { error, status, deck? }.
    save(uid, b) {
      const name = cleanText(b.name, DECK_LIMITS.name) || 'Deck';
      const chk = checkList(b.t);
      if (chk.error) return { error: chk.error, status: 400 };
      const c = typeof b.c === 'string' && b.c.length <= 150 ? cleanText(b.c, 150) || null : chk.cmd[0] ?? null;
      const src = cleanSource(b.src), t = now();
      if (b.id == null) {
        if (db.query('SELECT COUNT(*) AS n FROM decks WHERE user_id = ?').get(uid).n >= DECK_LIMITS.perUser) return { error: `At most ${DECK_LIMITS.perUser} decks per account.`, status: 400 };
        const id = Number(db.query('INSERT INTO decks (user_id, name, commander, list, source, cards, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .run(uid, name, c, b.t, src, chk.n, t, t).lastInsertRowid);
        return { deck: pub(one.get(id, uid)) };
      }
      const old = one.get(Number(b.id), uid);
      if (!old) return { error: 'This deck no longer exists.', status: 404 };
      if (b.rev !== old.rev) return { error: 'This deck was changed on another device.', status: 409, deck: pub(old) };
      db.query('UPDATE decks SET name = ?, commander = ?, list = ?, source = ?, cards = ?, rev = rev + 1, updated = ? WHERE id = ?')
        .run(name, c, b.t, src || old.source, chk.n, t, old.id);
      return { deck: pub(one.get(old.id, uid)) };
    },
    remove: (uid, id) => db.query('DELETE FROM decks WHERE id = ? AND user_id = ?').run(Number(id), uid).changes > 0,

    // ---- standard decks
    standard: () => standard.all().map(d => ({ id: d.id, archidekt: d.archidekt, name: d.name, group: d.grp, cards: d.cards, updated: d.updated, c: d.commander })),
    // the format of docs/decks.json, which the page reads from /decks.json
    decksJson() {
      const D = standard.all().filter(d => d.archidekt);
      const stand = D.reduce((m, d) => Math.max(m, d.updated), 0);
      return { stand: stand ? iso(stand).slice(0, 16) : '', decks: D.map(d => ({ id: d.archidekt, name: d.name, group: d.grp, updated: iso(d.updated).slice(0, 10), t: d.list })) };
    },
    // adds or replaces a standard deck from Archidekt (id, name and list as fetched)
    putStandard({ archidekt, name, t, group = 0 }, by = '') {
      const chk = checkList(t);
      if (chk.error) return { error: chk.error };
      const id = Number(archidekt);
      if (!Number.isInteger(id) || id < 1) return { error: 'Not an Archidekt deck.' };
      const old = db.query('SELECT * FROM decks WHERE user_id IS NULL AND archidekt = ?').get(id), tm = now();
      if (!old && db.query('SELECT COUNT(*) AS n FROM decks WHERE user_id IS NULL').get().n >= DECK_LIMITS.standard) return { error: `At most ${DECK_LIMITS.standard} standard decks.` };
      const g = Number.isInteger(group) && group >= 0 && group <= 8 ? group : 0, nm = cleanText(name, DECK_LIMITS.name) || 'Deck';
      if (old) {
        if (old.list === t && old.name === nm && old.grp === g) return { deck: old, same: true };
        db.query('UPDATE decks SET name = ?, commander = ?, list = ?, grp = ?, cards = ?, rev = rev + 1, updated = ? WHERE id = ?').run(nm, chk.cmd[0] ?? null, t, g, chk.n, tm, old.id);
      } else {
        db.query('INSERT INTO decks (user_id, name, commander, list, source, archidekt, grp, cards, created, updated) VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(nm, chk.cmd[0] ?? null, t, `https://archidekt.com/decks/${id}`, id, g, chk.n, tm, tm);
      }
      if (by) log(old ? 'standard deck updated: ' + nm : 'standard deck added: ' + nm, by);
      return { deck: db.query('SELECT * FROM decks WHERE user_id IS NULL AND archidekt = ?').get(id) };
    },
    removeStandard(id, by = '') {
      const d = db.query('SELECT name FROM decks WHERE id = ? AND user_id IS NULL').get(Number(id));
      if (!d) return false;
      db.query('DELETE FROM decks WHERE id = ? AND user_id IS NULL').run(Number(id));
      log('standard deck removed: ' + d.name, by);
      return true;
    },
    // ---- decks for computer opponents: every account can see the names of all decks (the lists stay on the server)
    // standard decks and the decks of every active account, with at least 40 cards
    catalog() {
      const rows = db.query('SELECT d.id, d.name, d.commander, d.cards, d.grp, u.id AS uid, u.name AS owner FROM decks d LEFT JOIN users u ON u.id = d.user_id WHERE d.cards >= 40 AND (d.user_id IS NULL OR u.disabled = 0) ORDER BY owner COLLATE NOCASE, d.name COLLATE NOCASE').all();
      const players = new Map();
      for (const d of rows) if (d.uid != null) (players.get(d.uid) ?? players.set(d.uid, { id: d.uid, name: d.owner, decks: [] }).get(d.uid)).decks.push({ id: d.id, name: d.name, c: d.commander, n: d.cards });
      return { players: [...players.values()], standard: rows.filter(d => d.uid == null).map(d => ({ id: d.id, name: d.name, c: d.commander, n: d.cards, group: d.grp })) };
    },
    // the deck a computer opponent plays: { deck: id } (any account's deck or a standard deck), or { random: uid } /
    // { random: 'std' } for a random deck of that account or of the standard decks. Returns { name, label, text, c, owner } or null.
    pickForBot(m) {
      let d = null;
      if (Number.isInteger(m?.deck)) d = db.query('SELECT d.*, u.name AS owner, u.disabled FROM decks d LEFT JOIN users u ON u.id = d.user_id WHERE d.id = ? AND d.cards >= 40').get(m.deck);
      else if (m?.random === 'std' || Number.isInteger(m?.random)) {
        const L = m.random === 'std'
          ? db.query('SELECT d.*, NULL AS owner, 0 AS disabled FROM decks d WHERE d.user_id IS NULL AND d.cards >= 40').all()
          : db.query('SELECT d.*, u.name AS owner, u.disabled FROM decks d JOIN users u ON u.id = d.user_id WHERE d.user_id = ? AND d.cards >= 40').all(m.random);
        d = L.length ? L[crypto.getRandomValues(new Uint32Array(1))[0] % L.length] : null;
      }
      if (!d || d.disabled) return null;
      // a random standard deck must not give itself away through the opponent's name
      return { name: d.owner || (m.random != null ? 'Computer' : d.name.split(',')[0]), label: m.random != null ? 'Random deck' : d.name, text: d.list, c: d.commander, owner: d.owner || null };
    },
    hasStandard: () => !!db.query('SELECT 1 FROM decks WHERE user_id IS NULL LIMIT 1').get(),
    // first start: the decks of the bundled decks.json become the standard decks
    seed(json) {
      if (this.hasStandard() || !Array.isArray(json?.decks)) return 0;
      let n = 0;
      for (const d of json.decks) {
        const t = String(d.t || '');
        const at = Date.parse(d.updated || '') || now();
        if (this.putStandard({ archidekt: d.id, name: d.name, t, group: +d.group || 0 }).deck) {
          db.query('UPDATE decks SET updated = ?, created = ? WHERE user_id IS NULL AND archidekt = ?').run(at, at, Number(d.id));
          n++;
        }
      }
      return n;
    },
  };
}
