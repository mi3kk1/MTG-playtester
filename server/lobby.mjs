// Lobby for online play: players connect, pick a name, open a table (room) or join one with its code.
// Pure logic without any network code: the WebSocket layer in app.mjs calls connect / message / disconnect
// and hands over a send function per connection. The game itself is not played here yet; see MULTIPLAYER.md.
//
// Protocol (JSON, one object per message, field t = type), version PROTOCOL:
//   client → server  {t:'hello', name}   {t:'create'}   {t:'join', code}   {t:'leave'}   {t:'ping'}
//   server → client  {t:'welcome', v, id}   {t:'room', code, host, seats:[{id, name}]}   {t:'left'}
//                    {t:'pong'}   {t:'error', code, msg}
import { randomUUID, getRandomValues } from 'node:crypto';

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

export function createLobby({ maxRooms = 50, maxSeats = 4, maxClients = 200, rate = { n: 20, per: 10_000 }, now = Date.now, code = roomCode } = {}) {
  const clients = new Map(), rooms = new Map();

  const send = (c, msg) => c.send(JSON.stringify(msg));
  const fail = (c, code, msg) => send(c, { t: 'error', code, msg });
  const state = r => ({ t: 'room', code: r.code, host: r.host, seats: r.seats.map(id => ({ id, name: clients.get(id).name })) });
  const broadcast = r => { const m = state(r); for (const id of r.seats) send(clients.get(id), m); };

  function leaveRoom(c) {
    const r = c.room && rooms.get(c.room);
    c.room = null;
    if (!r) return;
    r.seats = r.seats.filter(id => id !== c.id);
    if (!r.seats.length) { rooms.delete(r.code); return; }
    if (r.host === c.id) r.host = r.seats[0];
    broadcast(r);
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
  };

  return {
    // returns the new client's id, or null if the server is full (the caller closes the connection)
    connect(sendRaw, close = () => {}) {
      if (clients.size >= maxClients) return null;
      const c = { id: randomUUID(), name: null, room: null, send: sendRaw, close, hits: [] };
      clients.set(c.id, c);
      send(c, { t: 'welcome', v: PROTOCOL, id: c.id });
      return c.id;
    },
    message(id, raw) {
      const c = clients.get(id);
      if (!c) return;
      // at most rate.n messages per rate.per milliseconds; a client above that is disconnected
      const t = now();
      c.hits = c.hits.filter(x => t - x < rate.per);
      c.hits.push(t);
      if (c.hits.length > rate.n) { fail(c, 'rate', 'Too many messages.'); c.close(1008, 'rate limit'); return; }
      let m;
      try { m = JSON.parse(typeof raw === 'string' ? raw : Buffer.from(raw).toString('utf8')); } catch { return fail(c, 'json', 'Message is not JSON.'); }
      const h = m && typeof m === 'object' && !Array.isArray(m) && Object.hasOwn(handlers, m.t) ? handlers[m.t] : null;
      if (!h) return fail(c, 'type', 'Unknown message type.');
      h(c, m);
    },
    disconnect(id) {
      const c = clients.get(id);
      if (!c) return;
      leaveRoom(c);
      clients.delete(id);
    },
    stats: () => ({ clients: clients.size, rooms: rooms.size }),
  };
}
