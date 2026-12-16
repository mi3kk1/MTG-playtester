// One online game, in its own worker thread (see game.mjs). Messages in: init, start, act, leave.
// Messages out: views {seq, views:[JSON per seat], over}, error {seat, msg}.
import { makeHost } from './game.mjs';

let H = null, pace = 500, seq = 0, timer = null, busy = false;
const queue = [];

function post() {
  const n = H.G.players.length, views = [];
  for (let s = 0; s < n; s++) views.push(JSON.stringify(H.view(s)));
  postMessage({ t: 'views', seq: ++seq, views, over: H.over });
}
// runs the game on until a human decides; while only the computer plays, others see a step every `pace` ms
function run() {
  clearTimeout(timer); busy = true;
  const lc = H.G.lc;
  let r;
  try { r = H.drive(pace || 1e9); } catch (x) { r = 'error'; postMessage({ t: 'error', seat: null, msg: 'The game ran into an error: ' + x.message }); }
  if (r === 'more' || (pace && r === 'limit')) { if (H.G.lc !== lc) post(); timer = setTimeout(run, pace); return; }
  busy = false; post();
  if (queue.length) handle(queue.shift());
}
function handle(m) {
  if (busy) return queue.push(m);
  if (m.t === 'act') {
    const err = H.act(m.seat, m.n, m.a);
    if (err) { postMessage({ t: 'error', seat: m.seat, msg: err }); post(); return; }
    run();
  } else if (m.t === 'leave') { H.leave(m.seat); run(); }
}
onmessage = e => {
  const m = e.data;
  try {
    if (m.t === 'init') { pace = m.pace ?? 500; H = makeHost(); }
    else if (m.t === 'start') { H.start(m); run(); }
    else handle(m);
  } catch (x) { postMessage({ t: 'error', seat: m.seat ?? null, msg: 'The game ran into an error: ' + x.message }); }
};
