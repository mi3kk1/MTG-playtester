// Lobby for online play: players connect, pick a name, open a table (room) or join one with its code.
// Pure logic without any network code: the WebSocket layer in app.mjs calls connect / message / disconnect
// and hands over a send function per connection. The game itself is not played here yet; see MULTIPLAYER.md.
//
// Protocol (JSON, one object per message, field t = type), version PROTOCOL:
//   client → server  {t:'hello', name}   {t:'create'}   {t:'join', code}   {t:'leave'}   {t:'ping'}
//                    {t:'resume', token}   (first message after a reconnect: take the old seat back)
//   server → client  {t:'welcome', v, id, token}   {t:'room', code, host, seats:[{id, name, online}]}
//                    {t:'left'}   {t:'pong'}   {t:'error', code, msg}
// A player who loses the connection keeps the seat for `grace` milliseconds and can take it back with the
// token from 'welcome' (the browser keeps it per tab). The token is secret; ids are shown to everyone.
import { randomUUID, randomBytes, getRandomValues } from 'node:crypto';

export const PROTOCOL = 1;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 letters without 0/O and 1/I: easy to read out loud

export function roomCode(len = 6) {
  const b = getRandomValues(new Uint8Array(len));
  return [...b].map(x => ALPHABET[x % 32]).join(''); // 256 is a multiple of 32, so every letter is equally likely
}

// 1–24 visible characters, no control characters, inner spaces collapsed
export function cleanName(v) {
  if (typeof v !== 'string') return null;
  const s = v.normalize('NFC').replace(/[\p{C}]/gu, '').replace(/\s+/g, ' ').trim();
  return s.length >= 1 && [...s].length <= 24 ? s : null;
}

export function createLobby({ maxRooms = 50, maxSeats = 4, maxClients = 200, grace = 60_000, rate = { n: 20, per: 10_000 }, now = Date.now, code = roomCode } = {}) {
  const clients = new Map(), rooms = new Map(), tokens = new Map();

  const send = (c, msg) => { if (c.send) c.send(JSON.stringify(msg)); };
  const fail = (c, code, msg) => send(c, { t: 'error', code, msg });
  const state = r => ({ t: 'room', code: r.code, host: r.host, seats: r.seats.map(id => { const c = clients.get(id); return { id, name: c.name, online: !c.gone }; }) });
  const broadcast = r => { const m = state(r); for (const id of r.seats) send(clients.get(id), m); };

  function leaveRoom(c) {
    const r = c.room && rooms.get(c.room);
    c.room = null;
    if (!r) return;
    r.seats = r.seats.filter(id => id !== c.id);
    if (!r.seats.length) { rooms.delete(r.code); return; }
    if (r.host === c.id) r.host = r.seats.find(id => !clients.get(id).gone) ?? r.seats[0];
    broadcast(r);
  }
  function remove(c) {
    leaveRoom(c);
    clients.delete(c.id);
    tokens.delete(c.token);
  }

  const handlers = {
    hello(c, m) {
      const name = cleanName(m.name);
      if (!name) return fail(c, 'name', 'Name: 1 to 24 characters.');
      c.name = name;
      const r = c.room && rooms.get(c.room);
      if (r) broadcast(r);
    },
    create(c) {
      if (!c.name) return fail(c, 'name', 'Choose a name first.');
      if (c.room) return fail(c, 'busy', 'You are already at a table.');
      if (rooms.size >= maxRooms) return fail(c, 'full', 'No more tables can be opened right now.');
      let k;
      do k = code(); while (rooms.has(k));
      const r = { code: k, host: c.id, seats: [c.id], created: now() };
      rooms.set(k, r);
      c.room = k;
      broadcast(r);
    },
    join(c, m) {
      if (!c.name) return fail(c, 'name', 'Choose a name first.');
      if (c.room) return fail(c, 'busy', 'You are already at a table.');
      const r = typeof m.code === 'string' && rooms.get(m.code.trim().toUpperCase());
      if (!r) return fail(c, 'code', 'No table with this code.');
      if (r.seats.length >= maxSeats) return fail(c, 'full', 'This table is full.');
      r.seats.push(c.id);
      c.room = r.code;
      broadcast(r);
    },
    leave(c) {
      if (!c.room) return;
      leaveRoom(c);
      send(c, { t: 'left' });
    },
    ping(c) { send(c, { t: 'pong' }); },
    // returns the id the connection belongs to from now on
    resume(c, m) {
      const old = typeof m.token === 'string' && clients.get(tokens.get(m.token));
      if (!old || old === c) return fail(c, 'resume', 'This seat is no longer kept.');
      if (c.room) return fail(c, 'busy', 'You are already at a table.');
      // the old connection may still look alive (a reload is faster than its timeout): it is replaced
      if (!old.gone) { old.close?.(4000, 'replaced'); }
      old.send = c.send; old.close = c.close; old.gone = false; old.hits = c.hits;
      clients.delete(c.id); tokens.delete(c.token);
      send(old, { t: 'welcome', v: PROTOCOL, id: old.id, token: old.token });
      const r = old.room && rooms.get(old.room);
      if (r) broadcast(r); else send(old, { t: 'left' });
      return old.id;
    },
  };

  return {
    // returns the new client's id, or null if the server is full (the caller closes the connection)
    connect(sendRaw, close = () => {}) {
      if (clients.size >= maxClients) return null;
      const c = { id: randomUUID(), token: randomBytes(24).toString('base64url'), name: null, room: null, send: sendRaw, close, hits: [], gone: false, goneAt: 0 };
      clients.set(c.id, c);
      tokens.set(c.token, c.id);
      send(c, { t: 'welcome', v: PROTOCOL, id: c.id, token: c.token });
      return c.id;
    },
    // returns the client id this connection belongs to after the message (changes on a successful resume)
    message(id, raw) {
      const c = clients.get(id);
      if (!c || c.gone) return id;
      // at most rate.n messages per rate.per milliseconds; a client above that is disconnected
      const t = now();
      c.hits = c.hits.filter(x => t - x < rate.per);
      c.hits.push(t);
      if (c.hits.length > rate.n) { fail(c, 'rate', 'Too many messages.'); c.close(1008, 'rate limit'); return id; }
      let m;
      try { m = JSON.parse(typeof raw === 'string' ? raw : Buffer.from(raw).toString('utf8')); } catch { fail(c, 'json', 'Message is not JSON.'); return id; }
      const h = m && typeof m === 'object' && !Array.isArray(m) && Object.hasOwn(handlers, m.t) ? handlers[m.t] : null;
      if (!h) { fail(c, 'type', 'Unknown message type.'); return id; }
      return h(c, m) || id;
    },
    // a closed connection: at a table the seat is kept for `grace`, otherwise the client is removed.
    // sendRaw identifies the connection: a connection that was replaced by a resume no longer counts.
    disconnect(id, sendRaw) {
      const c = clients.get(id);
      if (!c || c.gone || (sendRaw && c.send !== sendRaw)) return;
      if (!c.room) return remove(c);
      c.gone = true; c.goneAt = now(); c.send = null; c.close = null;
      const r = rooms.get(c.room);
      if (r.seats.every(x => clients.get(x).gone)) return; // nobody left to tell
      if (r.host === c.id) r.host = r.seats.find(x => !clients.get(x).gone);
      broadcast(r);
    },
    // removes players whose grace time is over; app.mjs calls this every few seconds
    sweep() {
      const t = now();
      for (const c of [...clients.values()]) if (c.gone && t - c.goneAt >= grace) remove(c);
    },
    stats: () => ({ clients: [...clients.values()].filter(c => !c.gone).length, rooms: rooms.size }),
  };
}
