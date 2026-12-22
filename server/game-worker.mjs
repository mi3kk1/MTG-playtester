// One online game, in its own worker thread (see game.mjs). Messages in: init, start, act, leave, away.
// The clock: with opts.clock (seconds) a player who takes longer for one decision is replaced by the computer
// until they send 'back'; every command of theirs starts their time again.
// Messages out: views {seq, views:[JSON per seat], over}, error {seat, msg}.
import { makeHost } from './game.mjs';

let H = null, pace = 500, seq = 0, timer = null, busy = false, limit = 0, clk = null, fresh = false, mwt = null;
const queue = [];

function post() {
  const n = H.G.players.length, views = [];
  for (let s = 0; s < n; s++) views.push(JSON.stringify(H.view(s)));
  postMessage({ t: 'views', seq: ++seq, views, watch: JSON.stringify(H.view(-1)), over: H.over });
}
// runs the game on until a human decides; while only the computer plays, others see a step every `pace` ms
function run() {
  clearTimeout(timer); busy = true;
  const lc = H.G.lc;
  let r;
  try { r = H.drive(pace || 1e9, !!pace); } catch (x) { r = 'error'; postMessage({ t: 'error', seat: null, msg: 'The game ran into an error: ' + x.message }); }
  if (r === 'show') { post(); timer = setTimeout(run, Math.max(pace, 2000)); return; } // a spell or ability on the stack: everyone sees it with its bar
  if (r === 'turn' || r === 'attack') { post(); timer = setTimeout(run, Math.max(pace, r === 'turn' ? 900 : 1500)); return; } // a new turn, an attack: a moment to see it
  if (r === 'more' || (pace && r === 'limit')) { if (H.G.lc !== lc) post(); timer = setTimeout(run, pace); return; }
  busy = false; arm(); moment(); post();
  if (queue.length) handle(queue.shift());
}
// a "Moment!" window for someone else's triggered ability: when its time is up, the game goes on
function moment() {
  clearTimeout(mwt);
  const ms = H.momentArm();
  if (ms >= 0) mwt = setTimeout(() => { if (busy) return moment(); if (H.momentEnd()) run(); else moment(); }, ms + 40);
}
// starts the clock of the deciding player when the decision passes to someone else or they just acted
function arm() {
  const s = limit && !H.over ? H.owner() : null;
  if (s == null) { stopClock(); return; }
  if (clk && clk.seat === s && !fresh) return;
  stopClock(); fresh = false;
  clk = { seat: s, end: Date.now() + limit };
  clk.t = setTimeout(expire, limit);
  H.clock(s, clk.end);
}
function stopClock() { if (clk) clearTimeout(clk.t); clk = null; H.clock(null); }
function expire() {
  if (busy) { clk.t = setTimeout(expire, 200); return; }
  const s = clk?.seat; clk = null; H.clock(null);
  if (s != null && H.owner() === s && (H.passStop(s) || H.away(s))) run(); else { arm(); post(); }
}
function handle(m) {
  if (busy) return queue.push(m);
  if (m.t === 'act') {
    const err = H.onlineAct(m.seat, m.n, m.a);
    if (err) { postMessage({ t: 'error', seat: m.seat, msg: err }); post(); return; }
    if (clk && clk.seat === m.seat) fresh = true;
    run();
  } else if (m.t === 'leave') { H.leave(m.seat); run(); }
  else if (m.t === 'away') { if (H.away(m.seat, 'conn')) run(); }
}
onmessage = e => {
  const m = e.data;
  try {
    if (m.t === 'init') { pace = m.pace ?? 500; H = makeHost(); }
    else if (m.t === 'start') { const c = +m.opts?.clock; limit = c > 0 ? Math.min(3600, c) * 1000 : 0; H.start(m); run(); }
    else handle(m);
  } catch (x) { postMessage({ t: 'error', seat: m.seat ?? null, msg: 'The game ran into an error: ' + x.message }); }
};
