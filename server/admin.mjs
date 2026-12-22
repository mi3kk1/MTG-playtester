// Account administration on the server's command line. Whoever can run this has shell access to the server, so this is
// the owner. It works while the server runs (same database file, SQLite handles both).
//
//   bun server/admin.mjs setup                 invitation link for the admin account (only while there is none)
//   bun server/admin.mjs invite [days] [note]  invitation link for a friend (default 3 days, at most 14)
//   bun server/admin.mjs users                 all accounts
//   bun server/admin.mjs reset <name>          link to set a new password (24 hours), also for the admin
//   bun server/admin.mjs disable <name> | enable <name> | delete <name> | logout <name>
//   bun server/admin.mjs events [n]            the last n entries of the security log (default 30)
//   bun server/admin.mjs backup                a consistent copy of the database next to it (DATA_DIR/backup-DATE.sqlite)
//
// Docker: docker compose exec playtester bun server/admin.mjs <command>
// The links contain PUBLIC_URL (docker-compose.yml) when it is set.
import { join } from 'node:path';
import { rmSync, chmodSync } from 'node:fs';
import { loadConfig } from './config.mjs';
import { openAccounts, INVITE_DAYS, RESET_HOURS } from './accounts.mjs';

const cfg = loadConfig();
if (!cfg.dataDir) { console.error('DATA_DIR is not set: the accounts live in DATA_DIR/accounts.sqlite.'); process.exit(1); }
const acc = openAccounts(join(cfg.dataDir, 'accounts.sqlite'));
const [cmd, ...args] = process.argv.slice(2);
const link = tok => `${cfg.publicUrl || '<your address, e.g. https://mtg.example.org>'}/welcome#${tok}`;
const when = t => (t ? new Date(t).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '–');
const who = n => { const u = acc.userByName(n); if (!u) { console.error(`No account named "${n}".`); process.exit(1); } return u; };
const done = (ok, msg) => { console.log(ok ? msg : 'Not possible (the admin account cannot be changed this way).'); process.exit(ok ? 0 : 1); };

switch (cmd) {
  case 'setup': {
    if (acc.hasAdmin()) { console.error('There is already an admin account. Lost the password? bun server/admin.mjs reset <name>'); process.exit(1); }
    const r = acc.createInvite('admin', { hours: RESET_HOURS, by: 'console' });
    console.log(`Open this link within 24 hours and choose your admin name and password:\n\n  ${link(r.token)}\n\nThe link works once. Anyone who has it can become admin, so do not send it anywhere.`);
    break;
  }
  case 'invite': {
    const days = args[0] ? Number(args[0]) : INVITE_DAYS.def;
    if (!Number.isInteger(days) || days < 1 || days > INVITE_DAYS.max) { console.error(`Days: 1 to ${INVITE_DAYS.max}.`); process.exit(1); }
    const r = acc.createInvite('user', { days, note: args.slice(1).join(' '), by: 'console' });
    console.log(`Invitation, valid once until ${when(r.expires)}:\n\n  ${link(r.token)}`);
    break;
  }
  case 'users':
    for (const u of acc.users()) console.log(`${u.name.padEnd(24)} ${u.admin ? 'admin' : 'user '}  ${u.disabled ? 'DISABLED ' : u.locked ? 'LOCKED   ' : '         '} last login ${when(u.last_login)}, ${u.sessions} session(s)`);
    break;
  case 'reset': {
    const u = who(args.join(' '));
    const r = acc.createInvite('reset', { userId: u.id, hours: RESET_HOURS, by: 'console' });
    console.log(`Link for ${u.name} to set a new password, valid once for 24 hours:\n\n  ${link(r.token)}`);
    break;
  }
  case 'disable': { const u = who(args.join(' ')); done(acc.setDisabled(u.id, true, 'console'), `${u.name} is disabled and logged out.`); break; }
  case 'enable': { const u = who(args.join(' ')); done(acc.setDisabled(u.id, false, 'console'), `${u.name} can log in again.`); break; }
  case 'delete': { const u = who(args.join(' ')); done(acc.remove(u.id, 'console'), `${u.name} is deleted.`); break; }
  case 'logout': { const u = who(args.join(' ')); done(acc.logoutAll(u.id, 'console'), `${u.name} is logged out everywhere (open games end within a minute).`); break; }
  case 'events':
    for (const e of acc.events(Number(args[0]) || 30).reverse()) console.log(`${when(e.at)}  ${e.kind.padEnd(28)} ${e.user.padEnd(20)} ${e.ip}`);
    break;
  case 'backup': {
    const f = join(cfg.dataDir, `backup-${new Date().toISOString().slice(0, 10)}.sqlite`);
    rmSync(f, { force: true });
    acc.db.query('VACUUM INTO ?').run(f);
    try { chmodSync(f, 0o600); } catch {}
    console.log(`Saved ${f}. Copy it off the server, e.g.: docker compose cp playtester:${f} .`);
    break;
  }
  default:
    console.log('Commands: setup | invite [days] [note] | users | reset <name> | disable <name> | enable <name> | delete <name> | logout <name> | events [n] | backup');
    process.exit(cmd ? 1 : 0);
}
acc.close();
