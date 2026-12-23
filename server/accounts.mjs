// Accounts for the self-hosted server: users, login sessions and invitations, stored with bun:sqlite.
//
// Security model (see deploy/README.md, "Accounts"):
// - Nobody can sign up without an invitation. Only the server owner creates invitations: on the server's command line
//   (server/admin.mjs) or on the admin page, which only the one admin account can open.
// - There is exactly one admin. The first admin account comes from `bun server/admin.mjs setup` on the server itself;
//   the database refuses a second one (unique index), and no web request can make someone admin.
// - Passwords are hashed with argon2id (Bun.password). Session tokens, invitation tokens and reset tokens are random
//   (32 bytes) and only their SHA-256 hash is stored, so a copy of the database lets nobody log in.
// - Failed logins are limited per address and per account; every login, sign-up and admin action is logged in `events`.
import { Database } from 'bun:sqlite';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { chmodSync, existsSync } from 'node:fs';

export const SESSION_DAYS = 30;          // a normal login lasts at most this long
export const SESSION_IDLE_DAYS = 7;      // … and ends earlier after this long without use
export const ADMIN_SESSION_HOURS = 12;   // the admin has to log in again after this long
export const INVITE_DAYS = { def: 3, max: 14 };
export const RESET_HOURS = 24;
export const PASSWORD = { min: 10, max: 128 };
// wrong passwords in a row before a lock: from one address, and for the account from all addresses together
export const LOCK = { ip: 5, account: 50 };
const DAY = 86_400_000, HOUR = 3_600_000;

export const sha256 = s => createHash('sha256').update(s).digest('base64url');
export const newToken = () => randomBytes(32).toString('base64url');

// 3 to 24 characters: letters, digits, space, _ . -   starting and ending with a letter or digit
export function cleanAccountName(v) {
  if (typeof v !== 'string') return null;
  const s = v.normalize('NFC').replace(/\s+/g, ' ').trim();
  const n = [...s].length;
  return n >= 3 && n <= 24 && /^[\p{L}\p{N}](?:[\p{L}\p{N} _.-]*[\p{L}\p{N}])?$/u.test(s) ? s : null;
}
// why a password is not accepted ('' = fine)
export function passwordProblem(pw, name = '') {
  if (typeof pw !== 'string') return 'Enter a password.';
  const n = [...pw].length;
  if (n < PASSWORD.min) return `The password needs at least ${PASSWORD.min} characters.`;
  if (n > PASSWORD.max) return `The password can have at most ${PASSWORD.max} characters.`;
  if (name && pw.toLowerCase().includes(name.toLowerCase())) return 'The password must not contain your name.';
  if (new Set(pw).size < 5) return 'The password is too simple.';
  return '';
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  created INTEGER NOT NULL,
  last_login INTEGER,
  disabled INTEGER NOT NULL DEFAULT 0,
  failed INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS one_admin ON users(role) WHERE role = 'admin';
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created INTEGER NOT NULL,
  seen INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS invites (
  token TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('user','admin','reset')),
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  note TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  used_at INTEGER,
  used_by INTEGER
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  kind TEXT NOT NULL,
  user TEXT NOT NULL DEFAULT '',
  ip TEXT NOT NULL DEFAULT ''
);
`;

export function openAccounts(file, { now = Date.now, hash = pw => Bun.password.hash(pw, { algorithm: 'argon2id' }), verify = (pw, h) => Bun.password.verify(pw, h) } = {}) {
  const fresh = file !== ':memory:' && !existsSync(file);
  const db = new Database(file, { create: true, strict: true });
  if (fresh) try { chmodSync(file, 0o600); } catch {}
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA secure_delete = ON;');
  db.exec(SCHEMA);

  // argon2 needs 64 MB per hash: at most two at a time, the rest wait
  let busy = 0; const queue = [];
  async function limited(fn) {
    if (busy >= 2) await new Promise(r => queue.push(r));
    busy++;
    try { return await fn(); } finally { busy--; queue.shift()?.(); }
  }
  // wrong passwords per account and address: { f: count in a row, until: locked until, at: last try }
  const tries = new Map();
  // compared against when a name does not exist, so a wrong name takes as long as a wrong password
  let dummy = null;
  const dummyHash = async () => (dummy ??= await hash(newToken()));

  const q = {
    user: db.query('SELECT * FROM users WHERE id = ?'),
    byName: db.query('SELECT * FROM users WHERE name = ?'),
    admin: db.query("SELECT * FROM users WHERE role = 'admin'"),
    users: db.query('SELECT id, name, role, created, last_login, disabled, locked_until FROM users ORDER BY name COLLATE NOCASE'),
    session: db.query('SELECT s.*, u.name, u.role, u.disabled FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?'),
    invite: db.query('SELECT * FROM invites WHERE token = ?'),
    invites: db.query('SELECT rowid AS id, kind, note, created, expires, used_at, (SELECT name FROM users WHERE id = used_by) AS used_by FROM invites WHERE kind = \'user\' ORDER BY created DESC LIMIT 100'),
    log: db.query('INSERT INTO events (at, kind, user, ip) VALUES (?, ?, ?, ?)'),
    events: db.query('SELECT at, kind, user, ip FROM events ORDER BY id DESC LIMIT ?'),
  };
  const log = (kind, user = '', ip = '') => q.log.run(now(), kind, String(user).slice(0, 40), String(ip).slice(0, 64));

  let closed = false;
  function cleanup() {
    const t = now();
    db.query('DELETE FROM sessions WHERE expires < ? OR seen < ?').run(t, t - SESSION_IDLE_DAYS * DAY);
    db.query('DELETE FROM invites WHERE expires < ? AND used_at IS NULL').run(t - 30 * DAY);
    db.query('DELETE FROM events WHERE at < ?').run(t - 180 * DAY);
  }

  function createInvite(kind, { days = INVITE_DAYS.def, hours, note = '', userId = null, by = '', ip = '' } = {}) {
    if (kind === 'admin' && q.admin.get()) throw new Error('There is already an admin account.');
    const ms = hours != null ? hours * HOUR : Math.min(Math.max(1, Math.round(days)), INVITE_DAYS.max) * DAY;
    const token = newToken(), t = now();
    // only one open admin invitation or reset link at a time
    if (kind === 'admin') db.query("DELETE FROM invites WHERE kind = 'admin'").run();
    if (kind === 'reset') db.query("DELETE FROM invites WHERE kind = 'reset' AND user_id = ?").run(userId);
    db.query('INSERT INTO invites (token, kind, user_id, note, created, expires) VALUES (?, ?, ?, ?, ?, ?)')
      .run(sha256(token), kind, userId, String(note).replace(/[\p{C}]/gu, '').slice(0, 60), t, t + ms);
    log(kind === 'reset' ? 'reset link' : kind === 'admin' ? 'admin invitation' : 'invitation', by, ip);
    return { token, expires: t + ms };
  }
  // the invitation behind a token, if it can still be used
  function openInvite(token) {
    if (typeof token !== 'string' || !/^[\w-]{20,100}$/.test(token)) return null;
    const i = q.invite.get(sha256(token));
    if (!i || i.used_at || i.expires < now()) return null;
    if (i.kind === 'admin' && q.admin.get()) return null;
    if (i.kind === 'reset') { const u = q.user.get(i.user_id); if (!u) return null; return { kind: 'reset', name: u.name, expires: i.expires }; }
    return { kind: i.kind, expires: i.expires };
  }

  function newSession(u) {
    const token = newToken(), t = now();
    const life = u.role === 'admin' ? ADMIN_SESSION_HOURS * HOUR : SESSION_DAYS * DAY;
    db.query('INSERT INTO sessions (token, user_id, created, seen, expires) VALUES (?, ?, ?, ?, ?)').run(sha256(token), u.id, t, t, t + life);
    return { token, maxAge: Math.floor(life / 1000) };
  }
  const publicUser = u => ({ id: u.id ?? u.user_id, name: u.name, admin: u.role === 'admin' });

  return {
    db, log, cleanup,
    hasAdmin: () => !!q.admin.get(),
    createInvite, openInvite,

    // sign-up with an invitation (kind user or admin), or a new password with a reset link.
    // Returns { user, session } or { error }.
    async redeem(token, name, password, ip = '') {
      const inv = openInvite(token);
      if (!inv) return { error: 'This link is not valid any more. Ask for a new one.' };
      if (inv.kind === 'reset') name = inv.name;
      else {
        name = cleanAccountName(name);
        if (!name) return { error: 'Name: 3 to 24 characters, letters, digits, spaces, _ . -' };
        if (q.byName.get(name)) return { error: 'This name is already taken.' };
      }
      const bad = passwordProblem(password, name);
      if (bad) return { error: bad };
      const h = await limited(() => hash(password));
      const t = now(), th = sha256(token);
      try {
        const user = db.transaction(() => {
          // checked again inside the transaction: two requests with the same link cannot both succeed
          const i = q.invite.get(th);
          if (!i || i.used_at || i.expires < now()) throw new Error('used');
          let id;
          if (i.kind === 'reset') {
            id = i.user_id;
            db.query('UPDATE users SET hash = ?, failed = 0, locked_until = 0, last_login = ? WHERE id = ?').run(h, t, id);
            db.query('DELETE FROM sessions WHERE user_id = ?').run(id); // log out everywhere
          } else {
            id = Number(db.query('INSERT INTO users (name, hash, role, created, last_login) VALUES (?, ?, ?, ?, ?)').run(name, h, i.kind === 'admin' ? 'admin' : 'user', t, t).lastInsertRowid);
          }
          db.query('UPDATE invites SET used_at = ?, used_by = ? WHERE token = ?').run(t, id, th);
          return q.user.get(id);
        })();
        log(inv.kind === 'reset' ? 'password reset' : inv.kind === 'admin' ? 'admin created' : 'sign-up', user.name, ip);
        return { user: publicUser(user), session: newSession(user) };
      } catch (e) {
        if (String(e.message).includes('UNIQUE')) return { error: 'This name is already taken.' };
        return { error: 'This link is not valid any more. Ask for a new one.' };
      }
    },

    // Returns { user, session } or { error, locked }.
    async login(name, password, ip = '') {
      const n = typeof name === 'string' ? name.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 40) : '';
      const pw = typeof password === 'string' ? password.slice(0, PASSWORD.max * 4) : '';
      const u = n && q.byName.get(n);
      const t = now();
      // wrong passwords lock the account only for the address they came from, so nobody can lock a friend out by
      // guessing at their name; the whole account is locked only after very many wrong passwords from anywhere
      const key = u ? u.id + '|' + ip : '', mine = u && tries.get(key);
      if (u && (u.locked_until > t || mine?.until > t)) { log('login blocked', u.name, ip); return { error: 'Too many wrong passwords. Try again later.', locked: true }; }
      const ok = await limited(async () => (u ? verify(pw, u.hash) : (await verify(pw, await dummyHash()), false)));
      if (!ok || !u || u.disabled) {
        if (u && !ok) {
          const lockAfter = (n, k) => (n >= k ? t + Math.min(15 * 60_000 * 2 ** Math.min(n - k, 7), DAY) : 0);
          // this address: after 5 wrong passwords in a row locked 15 minutes, doubling up to a day
          const f = (mine?.f || 0) + 1;
          if (tries.size >= 10_000) for (const [k2, v] of tries) if (v.until < t && t - v.at > DAY) tries.delete(k2);
          tries.set(key, { f, until: lockAfter(f, LOCK.ip), at: t });
          const fa = u.failed + 1;
          db.query('UPDATE users SET failed = ?, locked_until = ? WHERE id = ?').run(fa, lockAfter(fa, LOCK.account), u.id);
        }
        log(u?.disabled && ok ? 'login disabled' : 'login failed', u ? u.name : '?' + n.slice(0, 20), ip);
        return { error: 'Wrong name or password.' };
      }
      db.query('UPDATE users SET failed = 0, locked_until = 0, last_login = ? WHERE id = ?').run(t, u.id);
      tries.delete(key);
      // a hash made with older settings is renewed
      if (!u.hash.startsWith('$argon2id$')) db.query('UPDATE users SET hash = ? WHERE id = ?').run(await limited(() => hash(pw)), u.id);
      log('login', u.name, ip);
      return { user: publicUser(u), session: newSession(u) };
    },

    // the user behind a session cookie, or null
    check(token) {
      if (typeof token !== 'string' || !/^[\w-]{40,60}$/.test(token)) return null;
      const th = sha256(token), s = q.session.get(th), t = now();
      if (!s) return null;
      // compared again in constant time (the lookup by hash already makes guessing hopeless)
      if (!timingSafeEqual(Buffer.from(s.token), Buffer.from(th))) return null;
      if (s.disabled || s.expires < t || s.seen < t - SESSION_IDLE_DAYS * DAY) { db.query('DELETE FROM sessions WHERE token = ?').run(th); return null; }
      if (t - s.seen > 5 * 60_000) db.query('UPDATE sessions SET seen = ? WHERE token = ?').run(t, th);
      return { ...publicUser(s), sid: th };
    },
    // is the session with this hash still valid? (for open WebSockets)
    alive(sid) {
      const s = db.query('SELECT s.expires, s.seen, u.disabled FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?').get(String(sid || ''));
      const t = now();
      return !!s && !s.disabled && s.expires >= t && s.seen >= t - SESSION_IDLE_DAYS * DAY;
    },
    logout(token) { if (typeof token === 'string') db.query('DELETE FROM sessions WHERE token = ?').run(sha256(token)); },

    async changePassword(userId, oldPw, newPw, ip = '') {
      const u = q.user.get(userId);
      if (!u) return { error: 'Not logged in.' };
      if (!(await limited(() => verify(String(oldPw || '').slice(0, PASSWORD.max * 4), u.hash)))) { log('password change failed', u.name, ip); return { error: 'The current password is wrong.' }; }
      const bad = passwordProblem(newPw, u.name);
      if (bad) return { error: bad };
      const h = await limited(() => hash(newPw));
      db.query('UPDATE users SET hash = ? WHERE id = ?').run(h, u.id);
      db.query('DELETE FROM sessions WHERE user_id = ?').run(u.id);
      log('password changed', u.name, ip);
      return { user: publicUser(u), session: newSession(u) };
    },

    // ---- for the admin page and server/admin.mjs
    users: () => q.users.all().map(u => ({ ...u, admin: u.role === 'admin', disabled: !!u.disabled, locked: u.locked_until > now(), sessions: db.query('SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?').get(u.id).n })),
    userByName: n => { const u = q.byName.get(String(n || '')); return u ? publicUser(u) : null; },
    invites: () => q.invites.all().map(i => ({ ...i, open: !i.used_at && i.expires >= now() })),
    revokeInvite(id, by = '', ip = '') {
      const r = db.query("DELETE FROM invites WHERE rowid = ? AND kind = 'user' AND used_at IS NULL").run(Number(id));
      if (r.changes) log('invitation revoked', by, ip);
      return r.changes > 0;
    },
    // disable/enable, delete, log out everywhere: never for the admin account itself
    setDisabled(userId, on, by = '', ip = '') {
      const u = q.user.get(userId);
      if (!u || u.role === 'admin') return false;
      db.query('UPDATE users SET disabled = ?, failed = 0, locked_until = 0 WHERE id = ?').run(on ? 1 : 0, u.id);
      if (on) db.query('DELETE FROM sessions WHERE user_id = ?').run(u.id);
      log(on ? 'account disabled: ' + u.name : 'account enabled: ' + u.name, by, ip);
      return true;
    },
    remove(userId, by = '', ip = '') {
      const u = q.user.get(userId);
      if (!u || u.role === 'admin') return false;
      db.query('DELETE FROM users WHERE id = ?').run(u.id);
      log('account deleted: ' + u.name, by, ip);
      return true;
    },
    logoutAll(userId, by = '', ip = '') {
      const u = q.user.get(userId);
      if (!u) return false;
      db.query('DELETE FROM sessions WHERE user_id = ?').run(u.id);
      log('logged out everywhere: ' + u.name, by, ip);
      return true;
    },
    events: (n = 100) => q.events.all(Math.min(Math.max(1, n), 500)),
    close: () => { closed = true; db.close(); },
    get closed() { return closed; },
  };
}
