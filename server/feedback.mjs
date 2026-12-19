// Feedback from players: a bug or a remark, written in the game and read only by the admin (admin center, tab "Feedback").
// Stored in the account database next to the decks. Each entry keeps the player's name, the text, the page version and,
// if the player agreed, the last lines of their own game log (only what that player saw).

export const FEEDBACK_LIMITS = { text: 2000, ctx: 4000, open: 1000 };

const clean = (v, max) => (typeof v === 'string' ? v.normalize('NFC').replace(/[^\P{C}\n]/gu, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'bug',
  text TEXT NOT NULL,
  ctx TEXT NOT NULL DEFAULT '',
  version TEXT NOT NULL DEFAULT '',
  done INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS feedback_created ON feedback(created);
`;

export function openFeedback(db, { now = Date.now, log = () => {} } = {}) {
  db.exec(SCHEMA);
  const pub = f => ({ id: f.id, name: f.name, kind: f.kind, text: f.text, ctx: f.ctx, version: f.version, done: !!f.done, created: f.created });
  return {
    // a new entry from a logged-in player; returns { ok } or { error }
    add(user, b) {
      const text = clean(b?.text, FEEDBACK_LIMITS.text);
      if (text.length < 3) return { error: 'Please write a few words.' };
      const open = db.query('SELECT COUNT(*) AS n FROM feedback WHERE done = 0').get().n;
      if (open >= FEEDBACK_LIMITS.open) return { error: 'The feedback box is full right now. Tell the server owner directly.' };
      const kind = b?.kind === 'idea' ? 'idea' : 'bug';
      db.query('INSERT INTO feedback (user_id, name, kind, text, ctx, version, created) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(user.id, user.name, kind, text, clean(b?.ctx, FEEDBACK_LIMITS.ctx), clean(b?.version, 40), now());
      return { ok: true };
    },
    // the admin center: newest first
    all: () => db.query('SELECT * FROM feedback ORDER BY done, created DESC LIMIT 2000').all().map(pub),
    openCount: () => db.query('SELECT COUNT(*) AS n FROM feedback WHERE done = 0').get().n,
    setDone(id, on, by = '') {
      const r = db.query('UPDATE feedback SET done = ? WHERE id = ?').run(on ? 1 : 0, id);
      return r.changes > 0;
    },
    remove(id, by = '') {
      const f = db.query('SELECT name FROM feedback WHERE id = ?').get(id);
      if (!f) return false;
      db.query('DELETE FROM feedback WHERE id = ?').run(id);
      log('feedback deleted (from ' + f.name + ')', by);
      return true;
    },
  };
}
