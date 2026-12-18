// Part of the interface, inserted by the build into ui.js at /*DECKSYNC*/ (order: src/ui-parts.js). Own decklists in the account.
// ---------- Own decklists, stored with the account on the self-hosted server ----------
// Only when the page comes from the server and someone is logged in (ON.acct). The server holds the master copy of every
// deck (server/decks.mjs); S.lists stays the browser's copy that the deck library, the editor and the game use. Each list
// that is on the server has sid (its id there), rev (the version it is based on) and h (a fingerprint of what was last
// in step with the server). save() calls DSYNC.hook: a moment later only changed lists are sent.
// - Changed here and on the server since: the server's version wins, this browser's version is kept as a copy.
// - The server refuses a list (e.g. two copies of a card): it stays here, marked with err, and is sent again once changed.
// - Lists made before logging in are taken over into the first account that logs in in this browser. Another account
//   in the same browser gets its own lists; the previous account's lists wait in localStorage until it logs in again.
const DS = { busy: false, again: false, t: null };
const dsHash = l => [l.n, l.t, l.c || '', l.f || ''].join('\u0001');
const dsUrl = f => (/^https:\/\/(www\.)?(archidekt|moxfield)\.com\/decks\//.test(f || '') ? f : '');
async function dsPost(path, body) {
  try {
    const r = await fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store'
    });
    let j = {};
    try {
      j = await r.json();
    } catch {}
    return { status: r.status, ...j };
  } catch {
    return { status: 0 };
  }
}
// a deck from the server as an entry of S.lists
function dsLocal(d, old = {}) {
  const l = {
    ...old,
    n: d.name,
    t: d.t,
    c: d.c || null,
    f: dsUrl(d.src) || old.f,
    at: new Date(d.updated).toISOString().slice(0, 10),
    sid: d.id,
    rev: d.rev
  };
  if (!l.f) delete l.f;
  delete l.err;
  delete l.eh;
  l.h = dsHash(l);
  return l;
}
const dsBare = l => {
  const x = { ...l };
  for (const k of ['sid', 'rev', 'h', 'err', 'eh']) delete x[k];
  return x;
};
// each account has its own lists in this browser
function dsAccount(name) {
  if (S.lacct === name) return;
  if (S.lacct) {
    LS.set('lists.' + S.lacct, { lists: S.lists, sids: S.sids || [] });
    const c = LS.get('lists.' + name, null);
    S.lists = c?.lists || {};
    S.sids = c?.sids || [];
    S.seats = S.seats.map((k, j) => (!k || PRE[k] || S.lists[k] || arkD(arkId(k)) ? k : j ? '' : 'shil'));
    DK = {};
  }
  S.lacct = name;
  LS.set('setup', S);
}
// sends one list; returns true if S.lists changed
async function dsPut(k) {
  const l = S.lists[k];
  if (!l || (l.err && l.eh === dsHash(l))) return false; // refused before and not changed since
  const r = await dsPost('/api/decks/save', {
    id: l.sid ?? null,
    rev: l.rev ?? null,
    name: l.n,
    t: l.t,
    c: l.c || null,
    src: dsUrl(l.f)
  });
  if (r.deck && r.status === 200) {
    S.lists[k] = dsLocal(r.deck, l);
    return true;
  }
  if (r.status === 409 && r.deck) {
    S.lists['u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)] = {
      ...dsBare(l),
      n: (l.n + ' (this device)').slice(0, 60)
    };
    S.lists[k] = dsLocal(r.deck, l);
    return true;
  }
  if (r.status === 404 && l.sid) {
    S.lists[k] = dsBare(l);
    return dsPut(k);
  }
  if (r.status === 400 || r.status === 413) {
    S.lists[k] = { ...l, err: r.error || 'The server did not accept this list.', eh: dsHash(l) };
    return true;
  }
  return false; // offline or busy: tried again with the next change or visit
}
async function dsSync() {
  if (!ON.acct) return;
  if (DS.busy) {
    DS.again = true;
    return;
  }
  DS.busy = true;
  let changed = false;
  try {
    dsAccount(ON.acct.name);
    const r = await dsPost('/api/decks/list', {});
    if (!Array.isArray(r.decks)) return;
    const srv = new Map(r.decks.map(d => [d.id, d]));
    const bySid = new Map(
      Object.entries(S.lists)
        .filter(([, l]) => l.sid)
        .map(([k, l]) => [l.sid, k])
    );
    // deleted here since the last sync
    for (const sid of S.sids || [])
      if (!bySid.has(sid) && srv.has(sid)) {
        await dsPost('/api/decks/delete', { id: sid });
        srv.delete(sid);
      }
    for (const [sid, k] of bySid) {
      const l = S.lists[k],
        d = srv.get(sid),
        dirty = dsHash(l) !== l.h;
      if (!d) {
        // deleted on another device: gone here too, unless it was changed here meanwhile
        if (dirty) S.lists[k] = dsBare(l);
        else delete S.lists[k];
        changed = true;
      } else if (dirty) changed = (await dsPut(k)) || changed;
      else if (d.rev !== l.rev) {
        S.lists[k] = dsLocal(d, l);
        changed = true;
      }
    }
    // made on another device
    for (const d of srv.values())
      if (!bySid.has(d.id)) {
        S.lists['d' + d.id] = dsLocal(d);
        changed = true;
      }
    // not on the server yet
    for (const k of Object.keys(S.lists)) if (!S.lists[k].sid) changed = (await dsPut(k)) || changed;
    S.sids = Object.values(S.lists)
      .map(l => l.sid)
      .filter(Boolean);
    LS.set('setup', S);
  } finally {
    DS.busy = false;
    if (changed) {
      DK = {};
      if (U.view !== 'game') render();
    }
    if (DS.again) {
      DS.again = false;
      dsSoon();
    }
  }
}
function dsSoon() {
  clearTimeout(DS.t);
  DS.t = setTimeout(dsSync, 800);
}
DSYNC.hook = () => {
  if (ON.acct) dsSoon();
};
DSYNC.start = () => dsSync();
// lists changed on another device show up when this tab is opened again
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && ON.acct) dsSoon();
});
