// HTTP side of the accounts (server/accounts.mjs): login cookie, the pages /login, /welcome, /account and /admin,
// and the JSON endpoints under /api/. Used by app.mjs when accounts are on.
//
// - The session cookie is HttpOnly and SameSite=Lax, and Secure with the __Host- prefix unless COOKIE_SECURE=0.
// - CSRF: every POST must name this server in its Origin header (not just any allowed WebSocket origin), must not be
//   marked cross-site by the browser (Sec-Fetch-Site) and must carry JSON; together with SameSite=Lax other sites
//   cannot act in a visitor's name.
// - The account pages run no inline scripts and load nothing from other hosts (PAGE_CSP): the invitation token after
//   '#' can only be read by the page's own script.
// - Login and sign-up are limited per address; behind Caddy (TRUST_PROXY=1) the address is the last X-Forwarded-For entry,
//   which Caddy sets itself.
// - Invitation and reset links carry their token after '#', so it never reaches a server log or another site.
import { readFileSync, statSync, statfsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INVITE_DAYS, SESSION_DAYS, SESSION_IDLE_DAYS, ADMIN_SESSION_HOURS, RESET_HOURS } from './accounts.mjs';
import { DECK_LIMITS } from './decks.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const page = f => readFileSync(join(HERE, 'pages', f), 'utf8');
export const PAGES = { auth: page('auth.html'), admin: page('admin.html'), authJs: page('auth.js'), adminJs: page('admin.js') };

// stricter than the game's CSP: no inline scripts, nothing from other hosts, no frames, no forms, no referrer
export const PAGE_CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'unsafe-inline'",
  "connect-src 'self'",
  "img-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

// CSRF check for POST: the Origin header must be this very server; behind Caddy with secure cookies it must be https.
export function sameSite(req, cfg) {
  const fetchSite = req.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin') return false;
  const origin = req.headers.get('origin');
  if (!origin || origin === 'null') return false;
  let u;
  try { u = new URL(origin); } catch { return false; }
  if (u.host !== req.headers.get('host')) return false;
  if (cfg.trustProxy && cfg.cookieSecure && u.protocol !== 'https:') return false;
  return u.protocol === 'https:' || u.protocol === 'http:';
}

export const cookieName = cfg => (cfg.cookieSecure ? '__Host-ctt' : 'ctt');
export function readCookie(req, name) {
  for (const part of (req.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}
export function sessionCookie(cfg, token, maxAge) {
  return `${cookieName(cfg)}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${cfg.cookieSecure ? '; Secure' : ''}`;
}

export function clientIP(req, server, cfg) {
  if (cfg.trustProxy) {
    const x = (req.headers.get('x-forwarded-for') || '').split(',').map(s => s.trim()).filter(Boolean).at(-1);
    if (x && x.length <= 64) return x;
  }
  try { return server?.requestIP?.(req)?.address || ''; } catch { return ''; }
}

// at most n hits per key within `per` milliseconds
export function limiter(n, per, now = Date.now) {
  const m = new Map();
  return {
    hit(key) {
      const t = now(), a = (m.get(key) || []).filter(x => t - x < per);
      a.push(t); m.set(key, a);
      if (m.size > 5000) for (const [k, v] of m) if (!v.some(x => t - x < per)) m.delete(k);
      return a.length > n;
    },
  };
}

// a path to go back to after login: only a path on this server
export function safeNext(v) {
  if (typeof v !== 'string' || !/^\/(?:[A-Za-z0-9._~!$&'()*+,;=:@%/-]|\?)*$/.test(v) || v.startsWith('//') || v.includes('\\') || v.length > 200) return '/';
  return v;
}

// per address: login tries per 15 minutes, sign-up tries and link checks per hour, account requests per minute
export const LIMITS = { login: 10, signup: 10, invite: 20, any: 120 };

// decks: the store from decks.mjs (or null); fetchDeck(url) loads an Archidekt or Moxfield deck ({ name, t, count, archidekt });
export function createAuth(cfg, accounts, { reply, json, kick = () => {}, kickSession = () => {}, limits = LIMITS, decks = null, fetchDeck = null, refreshStandard = null }) {
  const deckLimit = limiter(60, 60_000), importLimit = limiter(20, 60_000), feedbackLimit = limiter(5, 10 * 60_000);
  const loginLimit = limiter(limits.login, 15 * 60_000), signupLimit = limiter(limits.signup, 3600_000), inviteLimit = limiter(limits.invite, 3600_000), anyLimit = limiter(limits.any, 60_000);
  const page = { 'Content-Security-Policy': PAGE_CSP, 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' };
  const html = (req, body) => reply(req, 200, body, { 'Content-Type': 'text/html; charset=utf-8', ...page });
  const script = (req, body) => reply(req, 200, body, { 'Content-Type': 'text/javascript; charset=utf-8', ...page });
  const redirect = (req, to, extra = {}) => reply(req, 303, null, { Location: to, 'Cache-Control': 'no-store', ...extra });
  const withCookie = s => ({ 'Set-Cookie': sessionCookie(cfg, s.token, s.maxAge) });
  const clear = () => ({ 'Set-Cookie': sessionCookie(cfg, '', 0) });

  // the logged-in user of a request, or null
  const user = req => accounts.check(readCookie(req, cookieName(cfg)));

  // deck saves carry a whole list (up to 40,000 characters), everything else is small
  async function body(req, max = 4096) {
    if (!(req.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) return null;
    const t = await req.text();
    if (t.length > max) return null;
    try { const o = JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; }
  }

  // GET pages and POST /api/… that belong to the accounts; returns a Response, or null if the path is not one of them
  async function route(req, server, path) {
    const ip = clientIP(req, server, cfg), me = user(req);
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (path === '/login') return me ? redirect(req, safeNext(new URL(req.url).searchParams.get('next'))) : html(req, PAGES.auth);
      if (path === '/welcome') return html(req, PAGES.auth);
      if (path === '/account') return me ? html(req, PAGES.auth) : redirect(req, '/login?next=/account');
      // the admin page does not exist for anyone else
      if (path === '/admin') return me?.admin && cfg.adminWeb ? html(req, PAGES.admin) : null;
      if (path === '/auth.js') return script(req, PAGES.authJs);
      if (path === '/admin.js') return me?.admin && cfg.adminWeb ? script(req, PAGES.adminJs) : null;
      return null;
    }
    if (req.method !== 'POST' || !path.startsWith('/api/')) return null;
    if (!sameSite(req, cfg)) return json(req, 403, { error: 'Not allowed from another site.' });
    if (anyLimit.hit(ip)) return json(req, 429, { error: 'Too many requests. Wait a minute.' });
    const b = await body(req, path === '/api/decks/save' ? 48_000 : path === '/api/feedback' ? 16_000 : 4096);
    if (!b) return json(req, 400, { error: 'Bad request.' });

    switch (path) {
      case '/api/login': {
        if (loginLimit.hit(ip)) { accounts.log('login rate limit', '', ip); return json(req, 429, { error: 'Too many attempts. Try again in 15 minutes.' }); }
        const r = await accounts.login(b.name, b.password, ip);
        if (r.error) return json(req, r.locked ? 429 : 401, { error: r.error });
        return json(req, 200, { ok: true, user: r.user }, withCookie(r.session));
      }
      case '/api/invite': { // what an invitation or reset link is for, before the form is shown
        if (inviteLimit.hit(ip)) return json(req, 429, { error: 'Too many attempts. Try again later.' });
        const i = accounts.openInvite(b.token);
        return i ? json(req, 200, i) : json(req, 404, { error: 'This link is not valid any more. Ask for a new one.' });
      }
      case '/api/register': {
        if (signupLimit.hit(ip)) return json(req, 429, { error: 'Too many attempts. Try again later.' });
        const r = await accounts.redeem(b.token, b.name, b.password, ip);
        if (r.error) return json(req, 400, { error: r.error });
        kick(r.user.id); // after a password reset every old connection ends
        return json(req, 200, { ok: true, user: r.user }, withCookie(r.session));
      }
      case '/api/logout': {
        const tok = readCookie(req, cookieName(cfg));
        if (me) { accounts.log('logout', me.name, ip); kickSession(me.sid); }
        accounts.logout(tok);
        return json(req, 200, { ok: true }, clear());
      }
    }
    if (!me) return json(req, 401, { error: 'Not logged in.' });
    if (path === '/api/me') return json(req, 200, { user: { name: me.name, admin: me.admin && cfg.adminWeb } });
    if (path === '/api/password') {
      if (loginLimit.hit(ip)) return json(req, 429, { error: 'Too many attempts. Try again in 15 minutes.' });
      const r = await accounts.changePassword(me.id, b.old, b.password, ip);
      if (r.error) return json(req, 400, { error: r.error });
      kick(me.id);
      return json(req, 200, { ok: true }, withCookie(r.session));
    }

    // ---- a bug report or remark from the game: only the admin reads it (admin center, tab "Feedback")
    if (path === '/api/feedback') {
      if (!decks?.feedback) return json(req, 404, { error: 'Not found.' });
      if (feedbackLimit.hit(me.id)) return json(req, 429, { error: 'Thanks! You sent a lot just now. Wait a few minutes.' });
      const r = decks.feedback.add(me, b);
      return r.error ? json(req, 400, { error: r.error }) : json(req, 200, { ok: true });
    }

    // ---- the user's own decks (master copy on the server, src/ui-decksync.js keeps the browser's copy in step)
    if (path.startsWith('/api/decks/')) {
      if (!decks) return json(req, 404, { error: 'Not found.' });
      if (deckLimit.hit(me.id)) return json(req, 429, { error: 'Too many deck changes. Wait a minute.' });
      switch (path) {
        case '/api/decks/list': return json(req, 200, { decks: decks.list(me.id) });
        // every account's deck names, for computer opponents (the lists themselves stay on the server)
        case '/api/decks/catalog': return json(req, 200, decks.catalog(me.id));
        case '/api/decks/save': {
          const r = decks.save(me.id, b);
          return r.error ? json(req, r.status || 400, { error: r.error, ...(r.deck ? { deck: r.deck } : {}) }) : json(req, 200, { deck: r.deck });
        }
        case '/api/decks/delete': return json(req, 200, { ok: decks.remove(me.id, b.id) });
        case '/api/decks/import': { // an Archidekt or Moxfield link: loaded by the server and stored as a new deck of this account
          if (!fetchDeck || importLimit.hit(me.id)) return json(req, 429, { error: 'Too many imports. Wait a minute.' });
          let d;
          try { d = await fetchDeck(b.url); } catch (e) { return json(req, 502, { error: String(e?.message || e) }); }
          const r = decks.save(me.id, { name: d.name, t: d.t, src: typeof b.url === 'string' ? b.url.trim() : '' });
          return r.error ? json(req, 400, { error: r.error }) : json(req, 200, { deck: r.deck });
        }
      }
      return json(req, 404, { error: 'Not found.' });
    }

    // ---- admin only; anyone else gets the same answer as for an unknown path
    if (!path.startsWith('/api/admin/')) return json(req, 404, { error: 'Not found.' });
    if (!me.admin || !cfg.adminWeb) { accounts.log('admin refused', me.name, ip); return json(req, 404, { error: 'Not found.' }); }
    const by = me.name, id = Number(b.id);
    switch (path) {
      case '/api/admin/state':
        return json(req, 200, { users: accounts.users(), invites: accounts.invites(), events: accounts.events(100), inviteDays: INVITE_DAYS,
          usage: decks ? decks.usage() : null, feedbackOpen: decks?.feedback ? decks.feedback.openCount() : 0, settings: decks ? decks.settings() : null, storage: storage(), server: serverInfo() });
      case '/api/admin/settings': {
        if (!decks) return json(req, 404, { error: 'Not found.' });
        const r = decks.setSettings(b, by);
        return r.error ? json(req, 400, { error: r.error }) : json(req, 200, r);
      }
      case '/api/admin/invite': {
        const days = Number.isInteger(b.days) ? b.days : INVITE_DAYS.def;
        const r = accounts.createInvite('user', { days, note: typeof b.note === 'string' ? b.note : '', by, ip });
        return json(req, 200, { path: '/welcome#' + r.token, expires: r.expires });
      }
      case '/api/admin/revoke': return json(req, 200, { ok: accounts.revokeInvite(id, by, ip) });
      // every deck on the server (names and sizes, no lists); the admin can delete any of them
      case '/api/admin/feedback': return json(req, 200, { feedback: decks?.feedback ? decks.feedback.all() : [] });
      case '/api/admin/feedback/done': return json(req, 200, { ok: !!decks?.feedback?.setDone(id, !!b.on, by) });
      case '/api/admin/feedback/delete': return json(req, 200, { ok: !!decks?.feedback?.remove(id, by) });
      case '/api/admin/decks/all': return json(req, 200, { decks: decks ? decks.all() : [] });
      case '/api/admin/decks/get': { const d = decks?.adminGet(id); return d ? json(req, 200, { deck: d }) : json(req, 404, { error: 'This deck no longer exists.' }); }
      case '/api/admin/decks/delete': return json(req, 200, { ok: !!decks?.adminRemove(id, by) });
      // standard decks: decks for computer opponents, from Archidekt
      case '/api/admin/decks': return json(req, 200, { decks: decks ? decks.standard() : [] });
      case '/api/admin/decks/add': {
        if (!decks || !fetchDeck) return json(req, 404, { error: 'Not found.' });
        let d;
        try { d = await fetchDeck(b.url); } catch (e) { return json(req, 502, { error: String(e?.message || e) }); }
        if (!d.archidekt) return json(req, 400, { error: 'Standard decks come from Archidekt links.' });
        const r = decks.putStandard({ archidekt: d.archidekt, name: typeof b.name === 'string' && b.name.trim() ? b.name : d.name, t: d.t }, by);
        if (r.error) return json(req, 400, { error: r.error });
        return json(req, 200, { ok: true });
      }
      case '/api/admin/decks/remove': { const ok = !!decks?.removeStandard(id, by); return json(req, 200, { ok }); }
      case '/api/admin/decks/refresh': {
        if (!refreshStandard) return json(req, 404, { error: 'Not found.' });
        const r = await refreshStandard();
        return json(req, 200, r);
      }
      case '/api/admin/disable': { const ok = accounts.setDisabled(id, !!b.on, by, ip); if (ok && b.on) kick(id); return json(req, 200, { ok }); }
      case '/api/admin/delete': { const ok = accounts.remove(id, by, ip); if (ok) kick(id); return json(req, 200, { ok }); }
      case '/api/admin/logout': { const ok = accounts.logoutAll(id, by, ip); if (ok) kick(id); return json(req, 200, { ok }); }
      case '/api/admin/reset': {
        const u = accounts.users().find(x => x.id === id);
        if (!u || u.admin) return json(req, 200, { ok: false });
        const r = accounts.createInvite('reset', { userId: id, hours: RESET_HOURS, by, ip });
        return json(req, 200, { ok: true, path: '/welcome#' + r.token, expires: r.expires });
      }
    }
    return json(req, 404, { error: 'Not found.' });
  }

  // size of the account database (with its write-ahead log) and the free space where it lies
  function storage() {
    const f = accounts.db?.filename;
    if (!f || f === ':memory:') return null;
    const size = p => { try { return statSync(p).size; } catch { return 0; } };
    let disk = null;
    try { const s = statfsSync(dirname(f)); disk = { free: s.bavail * s.bsize, total: s.blocks * s.bsize }; } catch {}
    return { db: size(f) + size(f + '-wal'), disk };
  }
  // read-only: these come from environment variables (docker-compose.yml) and change with a restart
  const serverInfo = () => ({ publicUrl: cfg.publicUrl || '', decksRefreshHours: cfg.decksRefreshHours, trustProxy: !!cfg.trustProxy, maxRooms: cfg.maxRooms,
    sessionDays: SESSION_DAYS, sessionIdleDays: SESSION_IDLE_DAYS, adminHours: ADMIN_SESSION_HOURS, deckLimits: DECK_LIMITS });

  return { route, user };
}
