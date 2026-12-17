// HTTP side of the accounts (server/accounts.mjs): login cookie, the pages /login, /welcome, /account and /admin,
// and the JSON endpoints under /api/. Used by app.mjs when accounts are on.
//
// - The session cookie is HttpOnly and SameSite=Lax, and Secure with the __Host- prefix unless COOKIE_SECURE=0.
// - Every POST must come from a page of this server (Origin header) and carry JSON: other sites cannot send forms here.
// - Login and sign-up are limited per address; behind Caddy (TRUST_PROXY=1) the address is the last X-Forwarded-For entry,
//   which Caddy sets itself.
// - Invitation and reset links carry their token after '#', so it never reaches a server log or another site.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INVITE_DAYS } from './accounts.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const PAGES = { auth: readFileSync(join(HERE, 'pages', 'auth.html'), 'utf8'), admin: readFileSync(join(HERE, 'pages', 'admin.html'), 'utf8') };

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

export function createAuth(cfg, accounts, { reply, json, origin, kick = () => {}, kickSession = () => {}, limits = LIMITS }) {
  const loginLimit = limiter(limits.login, 15 * 60_000), signupLimit = limiter(limits.signup, 3600_000), inviteLimit = limiter(limits.invite, 3600_000), anyLimit = limiter(limits.any, 60_000);
  const sameOrigin = req => origin(req);
  const html = (req, body, extra = {}) => reply(req, 200, body, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  const redirect = (req, to, extra = {}) => reply(req, 303, null, { Location: to, 'Cache-Control': 'no-store', ...extra });
  const withCookie = s => ({ 'Set-Cookie': sessionCookie(cfg, s.token, s.maxAge) });
  const clear = () => ({ 'Set-Cookie': sessionCookie(cfg, '', 0) });

  // the logged-in user of a request, or null
  const user = req => accounts.check(readCookie(req, cookieName(cfg)));

  async function body(req) {
    if (!(req.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) return null;
    const t = await req.text();
    if (t.length > 4096) return null;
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
      return null;
    }
    if (req.method !== 'POST' || !path.startsWith('/api/')) return null;
    if (!sameOrigin(req)) return json(req, 403, { error: 'Not allowed from another site.' });
    if (anyLimit.hit(ip)) return json(req, 429, { error: 'Too many requests. Wait a minute.' });
    const b = await body(req);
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

    // ---- admin only; anyone else gets the same answer as for an unknown path
    if (!path.startsWith('/api/admin/')) return json(req, 404, { error: 'Not found.' });
    if (!me.admin || !cfg.adminWeb) { accounts.log('admin refused', me.name, ip); return json(req, 404, { error: 'Not found.' }); }
    const by = me.name, id = Number(b.id);
    switch (path) {
      case '/api/admin/state':
        return json(req, 200, { users: accounts.users(), invites: accounts.invites(), events: accounts.events(100), inviteDays: INVITE_DAYS });
      case '/api/admin/invite': {
        const days = Number.isInteger(b.days) ? b.days : INVITE_DAYS.def;
        const r = accounts.createInvite('user', { days, note: typeof b.note === 'string' ? b.note : '', by, ip });
        return json(req, 200, { path: '/welcome#' + r.token, expires: r.expires });
      }
      case '/api/admin/revoke': return json(req, 200, { ok: accounts.revokeInvite(id, by, ip) });
      case '/api/admin/disable': { const ok = accounts.setDisabled(id, !!b.on, by, ip); if (ok && b.on) kick(id); return json(req, 200, { ok }); }
      case '/api/admin/delete': { const ok = accounts.remove(id, by, ip); if (ok) kick(id); return json(req, 200, { ok }); }
      case '/api/admin/logout': { const ok = accounts.logoutAll(id, by, ip); if (ok) kick(id); return json(req, 200, { ok }); }
      case '/api/admin/reset': {
        const u = accounts.users().find(x => x.id === id);
        if (!u || u.admin) return json(req, 200, { ok: false });
        const r = accounts.createInvite('reset', { userId: id, hours: 24, by, ip });
        return json(req, 200, { ok: true, path: '/welcome#' + r.token, expires: r.expires });
      }
    }
    return json(req, 404, { error: 'Not found.' });
  }

  return { route, user };
}
