// Lobby and online games: players connect, pick a name, open a table (room) or join one with its code, choose a deck,
// say they are ready, and the host starts the game. Pure logic without network code: the WebSocket layer in app.mjs
// calls connect / message / disconnect and hands over a send function per connection.
//
// The game itself runs on the server (game.mjs, one worker per table). The host's browser only looks up cards the
// card data doesn't know yet and sends them with 'deal'; the decks are the ones the players chose here. Browsers send
// commands ('act'), and each one gets its own view of the game: other players' hands and every library stay
// face down. See MULTIPLAYER.md.
//
// Protocol (JSON, one object per message, field t = type), version PROTOCOL:
//   client → server  {t:'hello', name}  (ignored with accounts: the name is the account name)   {t:'create'}   {t:'join', code}   {t:'leave'}   {t:'ping'}
//                    {t:'resume', token}  first message after a reconnect: take the old seat back
//                    {t:'deck', label, text, c}   {t:'ready', on}
//                    host only: {t:'addai', name, label, text, c}  or, with accounts, {t:'addai', pick:{deck:id}|{random:uid|'std'}}   {t:'delai', i}   {t:'start', opts}   {t:'end'}
//                    {t:'deal', learned}  host only, after 'decks': cards the browser had to look up, then the game starts
//                    {t:'act', n, a}      a command (CM in ui.js) with its arguments
//                    {t:'chat', text}     a line for everyone at the table (at most 300 characters)
//   server → client  {t:'welcome', v, id, token}   {t:'left'}   {t:'pong'}   {t:'error', code, msg}
//                    {t:'room', code, host, playing, seats:[{id, name, online, ready, deck, cmd}], ai:[{name, deck, cmd}], watch:[names]}
//                    cmd: the names of the deck's commanders (public); missing without a deck and for a random deck, which stays a secret
//                    joining while a game runs makes you a spectator (view with seat -1: no hands, no libraries)
//                    {t:'decks', opts, players:[{id, name, ai, deck:{label, c}}], unknown:[names]}  to the host after 'start': the cards to look up, never the lists
//                    {t:'view', seq, seat, g}   the game as this player may see it, after every change
//                    {t:'chat', from, id, text, at}   {t:'chatlog', lines:[…]}  (the last 30 lines, on joining or coming back)
// A player who loses the connection keeps the seat for `grace` milliseconds and can take it back with the
// token from 'welcome' (the browser keeps it per tab). The token is secret; ids are shown to everyone.
// The host role waits just as long; then the next player online holds it until the host is back. While every player of a
// game is offline the game stands still (nobody's clock runs, the computer takes no seat) and is kept for `keep` milliseconds.
import { randomUUID, randomBytes, getRandomValues } from 'node:crypto';
import { createGame, unknownCards, deckCommanders } from './game.mjs';

export const PROTOCOL = 3;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 letters without 0/O and 1/I: easy to read out loud
export const LIMITS = { label: 80, text: 40_000, cmd: 160, state: 400_000, act: 16_000 };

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

// a deck as a browser sends it: a label for the others, the list itself and an optional commander choice
function cleanDeck(m) {
  const label = typeof m.label === 'string' ? m.label.replace(/[\p{C}]/gu, '').trim().slice(0, LIMITS.label) : '';
  if (!label || typeof m.text !== 'string' || !m.text.trim() || m.text.length > LIMITS.text) return null;
  const c = typeof m.c === 'string' && m.c.length <= LIMITS.cmd ? m.c : null;
  return { label, text: m.text, c };
}

export function createLobby({ maxRooms = 50, maxGames = Infinity, maxSeats = 4, maxClients = 200, perAccount = 6, grace = 60_000, keep = 3 * 3600_000, rate = { n: 20, per: 10_000 }, stateRate = { n: 80, per: 10_000 }, now = Date.now, code = roomCode, game = createGame, botDeck = null, unknown = unknownCards, commanders = deckCommanders } = {}) {
  const clients = new Map(), rooms = new Map(), tokens = new Map();

  const send = (c, msg) => { if (c?.send) c.send(typeof msg === 'string' ? msg : JSON.stringify(msg)); };
  const fail = (c, code, msg) => send(c, { t: 'error', code, msg });
  // worked out once per deck, because the table is sent again with every change
  const shown = d => { if (!d || d.secret) return {}; d.cmd ??= commanders(d.text, d.c); return d.cmd.length ? { cmd: d.cmd } : {}; };
  const view = r => ({
    t: 'room', code: r.code, host: r.host, playing: !!r.playing,
    seats: r.seats.map(id => { const c = clients.get(id); return { id, name: c.name, online: !c.gone, ready: !!c.ready, deck: c.deck?.label ?? null, ...shown(c.deck) }; }),
    ai: r.ai.map(a => ({ name: a.name, deck: a.deck.label, ...shown(a.deck) })),
    ...(r.watch?.length ? { watch: r.watch.map(id => clients.get(id)?.name ?? '?') } : {}),
  });
  const everyone = r => [...r.seats, ...(r.watch || [])]; // players and spectators
  const broadcast = r => { const m = JSON.stringify(view(r)); for (const id of everyone(r)) send(clients.get(id), m); };
  const roomOf = c => c.room && rooms.get(c.room);
  const isHost = (c, r) => r && r.host === c.id;
  const seatOf = (r, c) => r.ids ? r.ids.indexOf(c.id) : -1;
  // the game as seat k sees it; k = -1: a spectator, who sees no hand and no library
  const viewMsg = (r, k) => '{"t":"view","seq":' + r.seq + ',"seat":' + k + ',"g":' + (k < 0 ? r.wview : r.views[k]) + '}';
  // the game of a table: started after 'deal', stopped by 'end' or when the table is empty
  function stopGame(r) { r.game?.stop(); r.game = null; r.views = null; r.wview = null; r.ids = null; r.deal = null; r.held = false; r.seq = 0; }
  function startGame(r, learned) {
    const d = r.deal; r.deal = null; r.ids = d.players.map(p => p.id); r.views = null; r.seq = 0;
    r.game = game({
      onViews(m) {
        if (r.game !== g) return;
        r.seq = m.seq; r.views = m.views; r.wview = m.watch;
        r.ids.forEach((id, k) => { if (id) send(clients.get(id), viewMsg(r, k)); });
        if (m.watch) for (const id of r.watch || []) send(clients.get(id), viewMsg(r, -1));
      },
      onError(m) { if (r.game !== g) return; const id = m.seat != null ? r.ids[m.seat] : null; for (const x of id ? [id] : everyone(r)) fail(clients.get(x), 'act', m.msg); },
    });
    const g = r.game;
    g.start({ code: r.code, opts: d.opts, learned, players: d.players.map(p => ({ id: p.id, name: p.name, ai: p.ai, deck: { text: p.deck.text, c: p.deck.c } })) });
  }

  const allGone = r => r.seats.every(id => clients.get(id).gone);
  // nobody is there to play: the game stands still until the first player is back
  function hold(r) { const on = allGone(r); if (r.game && on !== !!r.held) { r.held = on; r.game.hold?.(on); } }
  // the host role goes to another seat; operator mode, if it is on, goes with it
  function setHost(r, id) {
    if (r.host === id) return;
    r.host = id;
    const k = r.ids ? r.ids.indexOf(id) : -1;
    if (k >= 0) r.game?.host?.(k);
  }
  // someone went away between 'start' and 'deal': no cards are dealt, everyone is back at the table and ready as before
  function cancelDeal(r, who) {
    const was = r.deal.ready;
    r.playing = false; stopGame(r);
    for (const id of r.seats) if (was.includes(id)) clients.get(id).ready = true;
    seatWatchers(r);
    broadcast(r);
    for (const id of everyone(r)) fail(clients.get(id), 'deal', `${who} left before the cards were dealt. The game has not started.`);
  }
  // spectators take the free seats for the next game
  function seatWatchers(r) {
    while (r.watch?.length && r.seats.length + r.ai.length < maxSeats) { const w = clients.get(r.watch.shift()); if (w) { w.watch = false; r.seats.push(w.id); } }
  }
  // makes room by closing the table that all its players left alone for the longest time (at least the grace time)
  function closeAbandoned(games) {
    let old = null, at = now() - grace;
    for (const r of rooms.values()) {
      if (games && !r.game || !allGone(r)) continue;
      const last = Math.max(...r.seats.map(id => clients.get(id).goneAt));
      if (last <= at) { old = r; at = last; }
    }
    if (!old) return false;
    for (const id of [...old.seats]) remove(clients.get(id));
    return true;
  }

  function leaveRoom(c) {
    const r = roomOf(c);
    c.room = null; c.ready = false;
    if (!r) return;
    if (c.watch) { c.watch = false; r.watch = r.watch.filter(id => id !== c.id); broadcast(r); return; }
    r.seats = r.seats.filter(id => id !== c.id);
    if (r.game) { const k = seatOf(r, c); if (k >= 0) r.game.leave(k); }
    if (!r.seats.length) { // the last player left: spectators leave too
      for (const id of r.watch || []) { const w = clients.get(id); if (w) { w.room = null; w.watch = false; send(w, { t: 'left' }); } }
      stopGame(r); rooms.delete(r.code); return;
    }
    if (r.host === c.id) setHost(r, r.seats.find(id => !clients.get(id).gone) ?? r.seats[0]);
    if (r.home === c.id) r.home = r.host;
    hold(r);
    if (r.deal) return cancelDeal(r, c.name);
    broadcast(r);
  }
  function remove(c) {
    leaveRoom(c);
    clients.delete(c.id);
    tokens.delete(c.token);
  }
  // hello, create and join first make sure the player has a name and no table yet
  function canSit(c) {
    if (!c.name) { fail(c, 'name', 'Choose a name first.'); return false; }
    if (c.room) { fail(c, 'busy', 'You are already at a table.'); return false; }
    return true;
  }
  function lobbyOnly(c, r) {
    if (!r) { fail(c, 'room', 'You are not at a table.'); return false; }
    if (r.playing) { fail(c, 'playing', 'The game has already started.'); return false; }
    return true;
  }

  const handlers = {
    hello(c, m) {
      if (c.uid) return; // with accounts the name is the account name
      const name = cleanName(m.name);
      if (!name) return fail(c, 'name', 'Name: 1 to 24 characters.');
      c.name = name;
      const r = roomOf(c);
      if (r) broadcast(r);
    },
    create(c) {
      if (!canSit(c)) return;
      if (rooms.size >= maxRooms && !closeAbandoned()) return fail(c, 'full', 'No more tables can be opened right now.');
      let k;
      do k = code(); while (rooms.has(k));
      const r = { code: k, host: c.id, home: c.id, seats: [c.id], ai: [], playing: false, game: null, views: null, ids: null, deal: null, seq: 0, created: now() };
      rooms.set(k, r);
      c.room = k; c.ready = false;
      broadcast(r);
    },
    join(c, m) {
      if (!canSit(c)) return;
      const r = typeof m.code === 'string' && rooms.get(m.code.trim().toUpperCase());
      if (!r) return fail(c, 'code', 'No table with this code.');
      if (r.playing) { // a game is running: watch it, and take a seat when it is over
        if ((r.watch ??= []).length >= 8) return fail(c, 'full', 'This table has enough spectators.');
        r.watch.push(c.id);
        c.room = r.code; c.ready = false; c.watch = true;
        broadcast(r);
        if (r.chat?.length) send(c, { t: 'chatlog', lines: r.chat });
        if (r.wview) send(c, viewMsg(r, -1));
        return;
      }
      if (r.seats.length + r.ai.length >= maxSeats) return fail(c, 'full', 'This table is full.');
      r.seats.push(c.id);
      c.room = r.code; c.ready = false;
      broadcast(r);
      if (r.chat?.length) send(c, { t: 'chatlog', lines: r.chat });
    },
    leave(c) {
      if (!c.room) return;
      leaveRoom(c);
      send(c, { t: 'left' });
    },
    ping(c) { send(c, { t: 'pong' }); },
    // table chat: to everyone at the table; the last 30 lines are kept for players who join or come back
    chat(c, m) {
      const r = roomOf(c);
      if (!r) return fail(c, 'room', 'You are not at a table.');
      const text = typeof m.text === 'string' ? m.text.replace(/[\p{C}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 300) : '';
      if (!text) return;
      const line = { from: c.name, id: c.id, text, at: now() };
      (r.chat ??= []).push(line); if (r.chat.length > 30) r.chat.shift();
      const msg = JSON.stringify({ t: 'chat', ...line });
      for (const id of everyone(r)) send(clients.get(id), msg);
    },
    deck(c, m) {
      const r = roomOf(c);
      if (!lobbyOnly(c, r)) return;
      const d = cleanDeck(m);
      if (!d) return fail(c, 'deck', 'This decklist cannot be used.');
      c.deck = d; c.ready = false;
      broadcast(r);
    },
    ready(c, m) {
      const r = roomOf(c);
      if (!lobbyOnly(c, r)) return;
      if (m.on && !c.deck) return fail(c, 'deck', 'Choose a deck first.');
      c.ready = !!m.on;
      broadcast(r);
    },
    addai(c, m) {
      const r = roomOf(c);
      if (!lobbyOnly(c, r)) return;
      if (!isHost(c, r)) return fail(c, 'host', 'Only the host can add computer opponents.');
      if (r.seats.length + r.ai.length >= maxSeats) return fail(c, 'full', 'This table is full.');
      // with accounts: a deck from the server (any account's deck or a standard deck, or a random one of them)
      if (m.pick && botDeck) {
        const d = botDeck(m.pick, c.uid ?? null);
        if (!d) return fail(c, 'deck', 'This deck is not available.');
        const base = cleanName(d.name) || 'Computer';
        let name = base;
        for (let i = 2; [...r.seats.map(id => clients.get(id)?.name), ...r.ai.map(a => a.name)].includes(name); i++) name = cleanName(`${base} ${i}`);
        r.ai.push({ name, deck: { label: d.label.slice(0, LIMITS.label), text: d.text, c: d.c, secret: m.pick.random != null } });
        return broadcast(r);
      }
      const name = cleanName(m.name), deck = cleanDeck(m);
      if (!name || !deck) return fail(c, 'deck', 'This computer opponent cannot be added.');
      r.ai.push({ name, deck });
      broadcast(r);
    },
    delai(c, m) {
      const r = roomOf(c);
      if (!lobbyOnly(c, r)) return;
      if (!isHost(c, r)) return fail(c, 'host', 'Only the host can remove computer opponents.');
      if (!Number.isInteger(m.i) || !r.ai[m.i]) return fail(c, 'ai', 'No such computer opponent.');
      r.ai.splice(m.i, 1);
      broadcast(r);
    },
    // checks the table and hands the host every deck; the host's browser looks up unknown cards and answers 'deal'
    start(c, m) {
      const r = roomOf(c);
      if (!lobbyOnly(c, r)) return;
      if (!isHost(c, r)) return fail(c, 'host', 'Only the host can start the game.');
      const P = r.seats.map(id => clients.get(id));
      if (P.length + r.ai.length < 2) return fail(c, 'few', 'At least two players are needed. Invite someone or add a computer opponent.');
      if (P.some(p => p.gone)) return fail(c, 'offline', 'Someone at the table has lost the connection.');
      if (P.some(p => !p.deck)) return fail(c, 'deck', 'Everyone needs a deck.');
      if (P.some(p => p.id !== c.id && !p.ready)) return fail(c, 'ready', 'Not everyone is ready yet.');
      stopGame(r);
      // every running game needs its own memory (server/config.mjs, maxGames)
      if ([...rooms.values()].filter(x => x.game || x.deal).length >= maxGames && !closeAbandoned(true)) return fail(c, 'full', 'The server is running as many games as it can hold. Try again when one of them is over.');
      r.playing = true;
      const ready = P.filter(p => p.ready).map(p => p.id);
      for (const p of P) p.ready = false;
      const opts = m.opts && typeof m.opts === 'object' && !Array.isArray(m.opts) ? Object.fromEntries(Object.entries(m.opts).filter(([k, v]) => /^\w{1,12}$/.test(k) && typeof v === 'string' && v.length < 20).slice(0, 8)) : {};
      r.deal = { opts, ready, players: [...P.map(p => ({ id: p.id, name: p.name, ai: false, deck: p.deck })), ...r.ai.map(a => ({ id: null, name: a.name, ai: true, deck: a.deck }))] };
      // the host gets the names of the cards to look up, never the lists: other players' decks stay on the server
      send(c, { t: 'decks', opts, players: r.deal.players.map(p => ({ id: p.id, name: p.name, ai: p.ai, deck: { label: p.deck.label, c: p.deck.c } })), unknown: unknown(r.deal.players.map(p => p.deck.text)) });
      broadcast(r);
    },
    end(c) {
      const r = roomOf(c);
      if (!r?.playing) return;
      if (!isHost(c, r)) return fail(c, 'host', 'Only the host can end the game.');
      r.playing = false; stopGame(r);
      seatWatchers(r);
      broadcast(r);
    },
    // the host's browser has looked up the cards the card data didn't know: the game starts
    deal(c, m) {
      const r = roomOf(c);
      if (!r?.playing || !r.deal) return fail(c, 'room', 'No game is waiting to be dealt.');
      if (!isHost(c, r)) return fail(c, 'host', 'Only the host deals.');
      const learned = Array.isArray(m.learned) ? m.learned.filter(e => e && typeof e === 'object' && !Array.isArray(e)).slice(0, 400) : [];
      startGame(r, learned);
    },
    act(c, m) {
      const r = roomOf(c), k = r ? seatOf(r, c) : -1;
      if (!r?.game || k < 0) return fail(c, 'room', 'No game is running at your table.');
      if (typeof m.n !== 'string' || m.n.length > 20 || (m.a != null && (typeof m.a !== 'object' || Array.isArray(m.a)))) return fail(c, 'act', 'Not a game action.');
      if (m.n === 'op' && !isHost(c, r)) return fail(c, 'act', 'Only the host can operate the table.');
      r.game.act(k, m.n, m.a || {});
    },
    // returns the id the connection belongs to from now on
    resume(c, m) {
      const old = typeof m.token === 'string' && clients.get(tokens.get(m.token));
      // with accounts a seat can only be taken back by the account that sat there
      if (!old || old === c || old.uid !== c.uid) return fail(c, 'resume', 'This seat is no longer kept.');
      if (c.room) return fail(c, 'busy', 'You are already at a table.');
      // the old connection may still look alive (a reload is faster than its timeout): it is replaced
      if (!old.gone) { old.close?.(4000, 'replaced'); }
      old.send = c.send; old.close = c.close; old.gone = false; old.away = false; old.hits = c.hits; old.shits = c.shits;
      clients.delete(c.id); tokens.delete(c.token);
      send(old, { t: 'welcome', v: PROTOCOL, id: old.id, token: old.token });
      const r = roomOf(old);
      if (r && r.home === old.id) setHost(r, old.id);
      if (r?.deal && r.host === old.id) cancelDeal(r, old.name); // reloaded while its browser was looking up cards
      if (r) { hold(r); broadcast(r); if (r.chat?.length) send(old, { t: 'chatlog', lines: r.chat }); const k = seatOf(r, old); if (r.views && k >= 0) send(old, viewMsg(r, k)); else if (old.watch && r.wview) send(old, viewMsg(r, -1)); } else send(old, { t: 'left' });
      return old.id;
    },
  };

  // at most n messages per `per` milliseconds; game actions have their own, larger budget
  function tooFast(c, t, state) {
    const k = state ? 'shits' : 'hits', lim = state ? stateRate : rate;
    c[k] = c[k].filter(x => t - x < lim.per);
    c[k].push(t);
    return c[k].length > lim.n;
  }

  return {
    // returns the new client's id, or null if the server is full (the caller closes the connection)
    // account: { uid, name } when the server has accounts; at most `perAccount` connections each
    connect(sendRaw, close = () => {}, account = null) {
      if (clients.size >= maxClients) return null;
      if (account && [...clients.values()].filter(x => x.uid === account.uid && !x.gone).length >= perAccount) return null;
      const c = { id: randomUUID(), token: randomBytes(24).toString('base64url'), uid: account?.uid ?? null, name: account ? cleanName(account.name) : null, room: null, deck: null, ready: false, send: sendRaw, close, hits: [], shits: [], gone: false, goneAt: 0 };
      clients.set(c.id, c);
      tokens.set(c.token, c.id);
      send(c, { t: 'welcome', v: PROTOCOL, id: c.id, token: c.token });
      return c.id;
    },
    // returns the client id this connection belongs to after the message (changes on a successful resume)
    message(id, raw) {
      const c = clients.get(id);
      if (!c || c.gone) return id;
      const text = typeof raw === 'string' ? raw : Buffer.from(raw).toString('utf8');
      const isState = text.startsWith('{"t":"act"') || text.startsWith('{"t":"deal"');
      if (text.length > (text.startsWith('{"t":"deal"') ? LIMITS.state : isState ? LIMITS.act : 64_000)) { fail(c, 'size', 'Message too large.'); c.close(1009, 'too large'); return id; }
      if (tooFast(c, now(), isState)) { fail(c, 'rate', 'Too many messages.'); c.close(1008, 'rate limit'); return id; }
      let m;
      try { m = JSON.parse(text); } catch { fail(c, 'json', 'Message is not JSON.'); return id; }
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
      hold(r);
      if (r.deal && r.host === c.id) return cancelDeal(r, c.name); // its browser was looking up cards and has lost them
      broadcast(r);
    },
    // removes players whose grace time is over; app.mjs calls this every few seconds
    // during a game the seat is not given up: the computer plays for it (as when the time per decision runs out)
    // and the player can take it back after reconnecting, for up to `keep` milliseconds. If nobody is there, the game waits.
    sweep() {
      const t = now();
      for (const c of [...clients.values()]) {
        if (!c.gone || t - c.goneAt < grace) continue;
        const r = roomOf(c), k = r?.game ? seatOf(r, c) : -1;
        if (k >= 0 && t - c.goneAt < keep) {
          if (allGone(r)) continue;
          if (!c.away) { c.away = true; r.game.away?.(k); }
          if (r.host === c.id) { setHost(r, r.seats.find(x => !clients.get(x).gone)); broadcast(r); }
          continue;
        }
        remove(c);
      }
    },
    stats: () => ({ clients: [...clients.values()].filter(c => !c.gone).length, rooms: rooms.size, games: [...rooms.values()].filter(r => r.playing).length }),
    // stops every game (server shutdown, tests)
    close() { for (const r of rooms.values()) stopGame(r); },
  };
}
