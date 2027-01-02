// One online game, in its own worker thread (see game.mjs). Messages in: init, start, act, leave, away.
// The clock: with opts.clock (seconds) a player who takes longer for one decision is replaced by the computer
// until they send 'back'; every command of theirs starts their time again.
// hold {on}: nobody is connected, the game stands still. host {seat}: the host changed, see pass in operator.js.
// Messages out: views {seq, views:[JSON per seat], over}, error {seat, msg}.
import { makeHost } from './game.mjs';

let H = null, pace = 500, seq = 0, timer = null, busy = false, limit = 0, mwt = null, held = false;
const clks = new Map(), fresh = new Set(); // seat → {end, t}; seats that just acted
const queue = [];

function post() {
  const n = H.G.players.length, views = [];
  for (let s = 0; s < n; s++) views.push(JSON.stringify(H.view(s)));
  postMessage({ t: 'views', seq: ++seq, views, watch: JSON.stringify(H.view(-1)), over: H.over });
}
// runs the game on until a human decides; while only the computer plays, others see a step every `pace` ms
function run() {
  clearTimeout(timer); busy = true;
  if (held) return; // 'hold' with on: false starts it again
  const lc = H.G.lc;
  let r;
  try { r = H.drive(pace || 1e9, !!pace); } catch (x) { r = 'error'; postMessage({ t: 'error', seat: null, msg: 'The game ran into an error: ' + x.message }); }
  if (r === 'show') { post(); timer = setTimeout(run, Math.max(pace, H.G.stack.at(-1).mwt)); return; }
  if (r === 'turn' || r === 'attack') { post(); timer = setTimeout(run, Math.max(pace, r === 'turn' ? 900 : 1500)); return; } // a new turn, an attack: a moment to see it
  if (r === 'more' || (pace && r === 'limit')) { if (H.G.lc !== lc) post(); timer = setTimeout(run, pace); return; }
  busy = false; arm(); moment(); post();
  drain();
}
// what came in while the computer was playing, one after the other; a refused command does not hold up the rest
function drain() { while (!busy && queue.length) safely(queue.shift()); }
function safely(m) { try { handle(m); } catch (x) { postMessage({ t: 'error', seat: m.seat ?? null, msg: 'The game ran into an error: ' + x.message }); } }
function hold(on) {
  held = on;
  if (!on) return run();
  busy = true; clearTimeout(timer); clearTimeout(mwt);
  for (const s of [...clks.keys()]) stopClock(s);
}
// a "Moment!" window for someone else's triggered ability: when its time is up, the game goes on
function moment() {
  clearTimeout(mwt);
  const ms = H.momentArm();
  if (ms >= 0) mwt = setTimeout(() => { if (busy) return moment(); if (H.momentEnd()) run(); else moment(); }, ms + 40);
}
// Everyone who may decide now has a clock (in combat several players at once); it starts again when they acted.
function arm() {
  const open = limit && !H.over ? H.open() : [];
  for (const s of [...clks.keys()]) if (!open.includes(s) || fresh.has(s)) stopClock(s);
  fresh.clear();
  for (const s of open) if (!clks.has(s)) {
    const end = Date.now() + limit;
    clks.set(s, { end, t: setTimeout(expire, limit, s) });
    H.clock(s, end);
  }
}
function stopClock(s) { clearTimeout(clks.get(s)?.t); clks.delete(s); H.clock(s, null); }
function expire(s) {
  const c = clks.get(s);
  if (!c) return;
  if (busy) { c.t = setTimeout(expire, 200, s); return; }
  stopClock(s);
  if (H.open().includes(s) && (H.passStop(s) || H.away(s))) run(); else { arm(); post(); }
}
function handle(m) {
  // the operator can step in between two steps, and a player can take their seat back, also when the game does not come to
  // rest (the computer plays for everyone)
  if (busy && (held || !(m.t === 'act' && ['op', 'back'].includes(m.n)))) return queue.push(m);
  if (m.t === 'act') {
    const err = H.onlineAct(m.seat, m.n, m.a);
    if (err) { postMessage({ t: 'error', seat: m.seat, msg: err }); post(); return; }
    if (clks.has(m.seat)) fresh.add(m.seat);
    run();
  } else if (m.t === 'leave') { H.leave(m.seat); run(); }
  else if (m.t === 'away') { if (H.away(m.seat, 'conn')) run(); }
}
onmessage = e => {
  const m = e.data;
  try {
    if (m.t === 'init') { pace = m.pace ?? 500; H = makeHost(); }
    else if (m.t === 'start') { const c = +m.opts?.clock; limit = c > 0 ? Math.min(3600, c) * 1000 : 0; H.start(m); run(); }
    else if (m.t === 'hold') hold(!!m.on);
    else if (m.t === 'host') { if (H.host(m.seat)) post(); }
    else { handle(m); drain(); }
  } catch (x) { postMessage({ t: 'error', seat: m.seat ?? null, msg: 'The game ran into an error: ' + x.message }); }
};
