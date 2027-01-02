// Part of the interface, inserted by the build into ui.js at /*OPERATOR*/ (order: src/ui-parts.js). Operator mode in an online game.
// ---------- Operator mode ----------
// A panel for the operator (the host, or whoever got the role) and the sub-operators: every step, card and player of the table can be set by hand. The server does it (server/operator.js),
// checks who may, and writes it into everyone's log. Cards are chosen by clicking them on the table while the panel is open.
const OPER = { open: false, id: null, p: 0, html: '', sure: 0, tab: 'flow', right: false, fold: false };
const OPTAB = [['flow', 'Game'], ['card', 'Card'], ['player', 'Player'], ['team', 'Team']];
// may this player operate, and is the mode on for them? G.opl: seat of the operator, also while the mode is off
const opMay = () => !!G?.net && !NET.spec && (G.opl === HU || !!G.subs?.includes(HU));
const opMine = () => G?.op != null && opMay();
const opSend = a => onSend({ t: 'act', n: 'op', a });
const opB = (l, a, x = '') => `<button type="button" data-op='${esc(JSON.stringify(a))}'${x}>${l}</button>`;
function opCard() {
  const w = OPER.id != null && where(OPER.id);
  if (!w || card(w.c).k === HIDK) return '<p>Click a card on the table, in a graveyard or in exile.</p>';
  const i = w.c, c = card(i), id = i.id, bf = w.z === 'bf', b = (l, a) => opB(l, { id, ...a }),
    Z = { bf: 'battlefield', hand: 'hand', gy: 'graveyard', ex: 'exile', cmd: 'command zone', lib: 'library' };
  const who = alive().map(p => `<option value="${p.i}"${p.i === (i.c ?? i.o) ? ' selected' : ''}>${esc(p.name)}</option>`).join('');
  return `<p><b lang="en">${esc(c.n)}</b> · ${esc(G.players[bf ? i.c : w.p.i].name)}, ${Z[w.z] || w.z}</p>${bf ? `
  <div class="r">${b(i.tap ? 'Untap' : 'Tap', { k: 'tap' })}${c.cr ? b(i.sick ? 'No summoning sickness' : 'Summoning sickness', { k: 'sick' }) : ''}${G.cb ? b('Out of combat', { k: 'out' }) : ''}</div>
  <div class="r">${b('+1/+1', { k: 'ctr', c: 'p1', n: 1 })}${b('−1/−1', { k: 'ctr', c: 'm1', n: 1 })}${i.loy != null ? b('Loyalty +', { k: 'ctr', c: 'loy', n: 1 }) + b('Loyalty −', { k: 'ctr', c: 'loy', n: -1 }) : ''}${c.t.includes('Saga') ? b('Lore +', { k: 'ctr', c: 'lo', n: 1 }) + b('Lore −', { k: 'ctr', c: 'lo', n: -1 }) : ''}${b('Charge +', { k: 'ctr', c: 'charge', n: 1 })}${b('Charge −', { k: 'ctr', c: 'charge', n: -1 })}</div>
  ${c.cr ? `<div class="r">${b('Damage +1', { k: 'dmg', n: 1 })}${b('Damage −1', { k: 'dmg', n: -1 })}<input class="n" id="opx" inputmode="numeric" aria-label="Power" value="${pow(i)}">/<input class="n" id="opy" inputmode="numeric" aria-label="Toughness" value="${tou(i)}"><button type="button" data-opa="pt">Set</button>${b('Reset', { k: 'pt', off: 1 })}</div>` : ''}` : ''}
  <div class="r"><select id="opto" aria-label="Player">${who}</select>${bf ? '<button type="button" data-opa="give">Gets control</button>' : '<button type="button" data-opa="bf">To the battlefield</button><button type="button" data-opa="bfe">… and enters (triggers)</button>'}</div>
  <div class="r">${[['Hand', 'hand'], ['Graveyard', 'gy'], ['Exile', 'ex'], ['Library top', 'top'], ['Library bottom', 'lib'], ...(i.cmd ? [['Command zone', 'cmd']] : [])].filter(z => z[1] !== w.z).map(([l, z]) => b('→ ' + l, { k: 'move', z })).join('')}</div>`;
}
function opPlayer() {
  const L = G.players.filter(p => !p.dead);
  if (!L.length) return '';
  if (!L.some(p => p.i === OPER.p)) OPER.p = L[0].i;
  const p = G.players[OPER.p], b = (l, a, x) => opB(l, { p: p.i, ...a }, x), pm = k => p.pm?.[k] || 0;
  return `<div class="r">${L.map(q => `<button type="button" data-opp="${q.i}"${q.i === p.i ? ' class="on"' : ''} aria-pressed="${q.i === p.i}">${esc(q.name)} ${q.life}</button>`).join('')}</div>
  <div class="r"><span>Life ${p.life}</span>${[-5, -1, 1, 5].map(n => b((n > 0 ? '+' : '−') + Math.abs(n), { k: 'life', n })).join('')}</div>
  <div class="r">${b('Draw a card', { k: 'draw' })}${b('Discard at random', { k: 'disc' })}${b('Mill a card', { k: 'mill' })}${b('Shuffle', { k: 'shuf' })}${b('Untap all', { k: 'untap' })}${b('One more land', { k: 'land' })}</div>
  <div class="r"><span>Mana</span>${[...'WUBRGC'].map(c => b(pips(c), { k: 'mana', c }, ` aria-label="Add ${c}"`)).join('')}</div>
  ${['poison', 'energy', 'experience'].map(c => `<div class="r"><span>${cap(c)} ${pm(c)}</span>${b('−', { k: 'pm', c, n: -1 }, ` aria-label="One ${c} less"`)}${b('+', { k: 'pm', c, n: 1 }, ` aria-label="One ${c} more"`)}</div>`).join('')}
  <div class="r"><input id="optk" placeholder="Soldier 1/1" aria-label="Token" size="14"><input class="n" id="optq" inputmode="numeric" value="1" aria-label="How many"><button type="button" data-opa="tok">Create token</button></div>
  <div class="r">${G.net.ids[p.i] != null ? b(p.away ? 'Give the seat back' : 'Computer plays this seat', { k: 'seat', on: p.away ? 0 : 1 }) : ''}${G.opl === HU ? `<button type="button" class="bad" data-opa="kick">${OPER.sure > Date.now() ? 'Really remove them?' : 'Remove from the game'}</button>` : ''}</div>`;
}
// who operates: the operator hands the role over or names sub-operators
function opTeam() {
  const L = G.players.filter(p => p.i !== G.opl && !p.ai && G.net.ids[p.i] != null);
  return `<h3>Operators</h3>${L.map(p => { const s = !!G.subs?.includes(p.i); return `<div class="r"><span>${esc(p.name)}${s ? ' · sub-operator' : ''}</span>${opB(s ? 'No longer sub-operator' : 'Make sub-operator', { k: 'sub', p: p.i, on: s ? 0 : 1 })}<button type="button" data-oplead="${p.i}">${OPER.lead === p.i && OPER.sure > Date.now() ? 'Really hand over?' : 'Hand over the role'}</button></div>`; }).join('') || '<p>Nobody else is here to take the role.</p>'}
  <p>A sub-operator can use this panel like you, but can’t name operators or remove players. If you hand over the role, the other player decides about operators from then on${onHost() ? '; as the host you can always take it back' : ''}.</p>`;
}
function opBody() {
  const lead = G.opl === HU, back = onHost() && !lead ? `<div class="r"><span>Operator: ${esc(G.players[G.opl].name)}</span>${opB('Take the role back', { k: 'lead', p: HU })}</div>` : '';
  if (!opMay()) return back;
  if (G.op == null) return `<p>For emergencies: you can set every step, card and player of this table by hand, also when it isn’t your turn. Everyone sees that the mode is on and reads every change in the log. Hands and libraries of the others stay hidden from you. While it is on, every player can also use the tools by hand (life, mana, moving cards) when it is their decision.</p><div class="r">${opB('Switch on operator mode', { k: 'on' }, ' class="on"')}</div>${lead ? opTeam() : back}`;
  const open = G.opPause || G.over ? [] : momentOpenNow() ? [G.priority.seat] : G.open || [], S = [...G.stack].reverse();
  const tab = OPER.tab === 'team' && !lead ? 'flow' : OPER.tab;
  return `${back}<div class="r">${G.opPause ? opB('Go on', { k: 'pause', on: 0 }, ' class="on"') : opB('Pause the game', { k: 'pause', on: 1 })}${opB(`Step back${G.opBack ? ' (' + G.opBack + ')' : ''}`, { k: 'back' }, G.opBack ? '' : ' disabled')}${opB('Switch off', { k: 'off' })}</div>
  <div class="r optb">${OPTAB.filter(t => lead || t[0] !== 'team').map(([k, l]) => `<button type="button" data-opt="${k}" aria-pressed="${k === tab}"${k === tab ? ' class="on"' : ''}>${l}</button>`).join('')}</div>
  ${tab === 'card' ? opCard() : tab === 'player' ? opPlayer() : tab === 'team' ? opTeam() : opFlow(open, S)}`;
}
const opFlow = (open, S) => `<h3>Waiting for</h3>${open.map(k => `<div class="r"><span>${esc(G.players[k].name)}</span>${opB('Decide for them', { k: 'force', p: k })}</div>`).join('') || `<p>${G.opPause ? 'The game is paused. Your changes still work.' : 'Nobody'}</p>`}
  <h3>Stack</h3>${S.map((s, k) => `<div class="r"><span lang="en">${esc(card(s.c).n)} · ${esc(G.players[s.p].name)}</span>${k ? '' : opB('Resolve', { k: 'resolve', id: s.id })}${opB('Remove', { k: 'remove', id: s.id })}</div>`).join('') || '<p>Empty</p>'}
  <h3>Turn: ${esc(G.players[Math.max(0, G.active)].name)}</h3><div class="r">${G.cb ? opB('End combat', { k: 'jump', to: 'combatEnd' }) : ''}${opB('Back to the main phase', { k: 'jump', to: 'main' })}${opB('To the end step', { k: 'jump', to: 'end' })}</div>
  <div class="r"><span>New turn for</span>${alive().map(p => opB(esc(p.name), { k: 'jump', to: 'turn', p: p.i })).join('')}</div>`;
const momentOpenNow = () => !!G.stack.at(-1) && momentOpen(G.stack.at(-1));
function operPanel() {
  let e = $('#oper');
  for (const x of document.querySelectorAll('.opsel')) x.classList.remove('opsel');
  if (!OPER.open || !G?.net || U.view !== 'game' || NET.spec || !(onHost() || opMay())) { e?.remove(); OPER.html = ''; return; }
  if (!e) {
    e = document.createElement('section'); e.id = 'oper'; e.setAttribute('aria-label', 'Operator mode'); document.body.append(e); OPER.html = '';
    e.addEventListener('click', opClick);
    e.addEventListener('keydown', x => { x.stopPropagation(); if (x.key === 'Escape') H.operator(); });
  }
  if (opMine() && OPER.id != null) { const w = where(OPER.id), c = w && elOf({ id: OPER.id }); if (c?.classList.contains('c')) c.classList.add('opsel'); }
  const h = `<header><b>Operator mode</b><button type="button" class="mv" data-opa="side" aria-label="Move the panel to the other side">⇄</button><button type="button" data-opa="fold" aria-expanded="${!OPER.fold}">${OPER.fold ? 'Unfold' : 'Fold'}</button><button type="button" data-opa="close" aria-label="Close">×</button></header>${U.note ? `<p class="err" role="alert">${esc(U.note)}</p>` : ''}${OPER.fold ? '' : opBody()}`;
  e.classList.toggle('rt', OPER.right);
  if (h === OPER.html) return;
  // what is being typed stays; power and toughness follow the card
  const f = document.activeElement, id = e.contains(f) ? f.id : '', keep = ['optk', 'optq'].map(k => [k, $('#' + k)?.value]), top = e.scrollTop;
  e.innerHTML = OPER.html = h; e.scrollTop = top;
  for (const [k, v] of keep) if (v != null && $('#' + k)) $('#' + k).value = v;
  if (id) $('#' + id)?.focus();
}
function opClick(ev) {
  const b = ev.target.closest('button'), n = s => { const v = $(s)?.value.trim(); return /^\d+$/.test(v) ? +v : null; };
  if (!b) return;
  U.note = '';
  if (b.dataset.op) return opSend(JSON.parse(b.dataset.op));
  if (b.dataset.opt) { OPER.sure = 0; OPER.tab = b.dataset.opt; return operPanel(); }
  if (b.dataset.oplead) { // asks once more, like removing a player
    const p = +b.dataset.oplead;
    if (OPER.lead === p && OPER.sure > Date.now()) { OPER.sure = 0; OPER.lead = null; return opSend({ k: 'lead', p }); }
    OPER.lead = p; OPER.sure = Date.now() + 5000; setTimeout(operPanel, 5050); return operPanel();
  }
  if (b.dataset.opp) { OPER.p = +b.dataset.opp; OPER.sure = 0; return operPanel(); }
  const id = OPER.id, to = +$('#opto')?.value;
  switch (b.dataset.opa) {
    case 'close': return H.operator();
    case 'side': OPER.right = !OPER.right; return operPanel();
    case 'fold': OPER.fold = !OPER.fold; return operPanel();
    case 'pt': return opSend({ k: 'pt', id, x: n('#opx'), y: n('#opy') });
    case 'give': return opSend({ k: 'give', id, p: to });
    case 'bf': return opSend({ k: 'move', id, z: 'bf', p: to });
    case 'bfe': return opSend({ k: 'move', id, z: 'bf', p: to, e: 1 });
    case 'tok': return opSend({ k: 'tok', p: OPER.p, v: $('#optk').value, q: n('#optq') || 1 });
    case 'kick':
      if (OPER.sure > Date.now()) { OPER.sure = 0; return opSend({ k: 'kick', p: OPER.p }); }
      OPER.sure = Date.now() + 5000; setTimeout(operPanel, 5050); return operPanel();
  }
}
// a click on a card chooses it for the panel; the table reacts as always
document.addEventListener('click', e => {
  if (!OPER.open || !opMine() || e.target.closest('#oper')) return;
  const id = +e.target.closest('[data-id]')?.dataset.id;
  if (id > 0 && where(id)) { OPER.id = id; OPER.tab = 'card'; operPanel(); }
}, true);
Object.assign(H, { operator() { OPER.open = !OPER.open; netBar(); } });
