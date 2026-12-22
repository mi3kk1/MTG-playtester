// Part of the interface, inserted by the build into ui.js at /*SETUP*/ (order: src/ui-parts.js). Setup page: decklists, deck menu, seats, the paste-a-list dialog.
// ---------- Setup ----------
const deckText = k => S.lists[k]?.t ?? (PRE[k] ? preList(k) : '');
function getDeck(k) {
  const t = deckText(k),
    c = S.lists[k]?.c,
    h = t + '|' + c;
  if (DK[k]?.h === h) return DK[k].d;
  const d = parseDeck(t);
  if (c && d.can.includes(c) && d.cmd[0] !== c) setCmd(d, c);
  for (const u of d.unknown) u.s = suggest(u.n);
  DK[k] = { h, d };
  return d;
}
const dname = k => S.lists[k]?.n || PRE[k]?.name || 'Deck';
function mix(d) {
  const r = { Counter: 0, Removal: 0, Boardwipes: 0, Edicts: 0, 'Graveyard hate': 0 };
  for (const [n, q] of [...d.cards, ...d.cmd.map(n => [n, 1])]) {
    const c = find(n),
      h = o => c.fx.some(f => f.op === o);
    if (h('C')) r.Counter += q;
    if (h('W') || h('X')) r.Boardwipes += q;
    else if (h('K') || h('S')) r.Removal += q;
    if (h('E')) r['Edicts'] += q;
    if (h('G') || h('Y')) r['Graveyard hate'] += q;
  }
  return r;
}
// Deck menu: your own lists (on a server with accounts: the decks of your account), then the sample decks.
// Player decks are not part of the repository or the page; they live in each account on the server.
const abc = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' });
function deckGroups() {
  const R = [
    ['Your lists', Object.keys(S.lists)],
    ['Sample decks', Object.keys(PRE).filter(k => !S.noPre || S.seats.includes(k))]
  ];
  return R.filter(([, L]) => L.length).map(([g, L]) => [g, L.sort((a, b) => abc(dname(a), dname(b)))]);
}
function seat(j, o = {}) {
  const k = S.seats[j],
    me = !j,
    d = k ? getDeck(k) : null,
    own = k && S.lists[k],
    cmd = d?.cmd[0],
    rec = me && LS.get('rec', {})[k];
  const opt = (v, t) => `<option value="${esc(v)}"${v === k ? ' selected' : ''}>${esc(t)}</option>`;
  return (
    `<section class="seat${me ? ' me' : ''}"><h2>${me ? 'Your deck' : 'Opponent ' + j}</h2>
  ${k && !o.on ? `<label class="nm">${me ? 'Your name' : 'Name'}<input id="name${j}" data-c="name" data-j="${j}" maxlength="18" autocomplete="off" value="${esc(S.names?.[j] || '')}" placeholder="${me ? 'You' : esc(dname(k).split(',')[0])}"></label>` : ''}
  <select id="seat${j}" data-c="seat" data-j="${j}" aria-label="Choose deck">${!me ? opt('', 'Empty seat') : ''}${deckGroups()
    .map(([g, L]) => `<optgroup label="${esc(g)}">${L.map(x => opt(x, dname(x))).join('')}</optgroup>`)
    .join('')}</select>${PLUS.seatBtns(j)}` +
    (!k
      ? '<p class="dim">Nobody sits here.</p>'
      : (cmd ? cardEl({ id: -1 - j, k: cmd }, { a: 'noop', raw: 0 }) : '') +
        `<div><b>${d.n} cards</b>${d.n && d.n !== 100 ? ` <span class="bad">(Commander: 100)</span>` : ''}${d.n && !cmd ? '<br><span class="bad">No commander found</span>' : ''}${d.unknown.length ? `<br><span class="bad">${d.unknown.length} card${d.unknown.length > 1 ? 's' : ''} not found</span>` : ''}</div>` +
        lernInfo(d, j) +
        `<div class="mix">${Object.entries(mix(d))
          .map(([a, n]) => `<span>${a}</span><i style="width:${Math.min(100, n * 5)}%"></i><b>${n}</b>`)
          .join('')}</div>` +
        (me && rec ? `<div>Record with this deck: ${rec.w} wins, ${rec.l} losses</div>` : '') +
        `<div class="row"><button class="b s" data-a="edit" data-j="${j}">Edit as text</button>${own ? `<button class="b s" data-a="del" data-j="${j}">Delete</button>` : ''}</div>`) +
    `</section>`
  );
}

// Dialog: paste decklist
function impInfo() {
  const m = U.imp,
    d = (m.d = parseDeck(DIO.read(m.t).t));
  if (m.c && d.can.includes(m.c) && d.cmd[0] !== m.c) setCmd(d, m.c);
  for (const u of d.unknown) u.s = suggest(u.n);
  if (!d.n && !d.unknown.length)
    return '<p class="dim">Once you paste something, you will see here what was recognized.</p>';
  const la = d.cards.reduce((a, [n, q]) => a + (find(n).land ? q : 0), 0);
  return (
    `<div><b>${d.n} cards recognized</b>, ${la} of them lands${d.n !== 100 ? ` <span class="bad">(Commander decks have 100)</span>` : ''}</div>` +
    (d.can.length
      ? `<label>Commander<select id="impc" data-c="impc">${d.can.map(n => `<option${n === d.cmd[0] ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`
      : d.n
        ? '<div class="bad">No legendary creature found. You can still play, just without a commander.</div>'
        : '') +
    neuInfo(d) +
    lernInfo2(d) +
    (d.unknown.length && !lst.busy
      ? `<div><b class="bad">Not found, will be left out:</b></div>${d.unknown
          .slice(0, 12)
          .map(
            u =>
              `<div class="row"><span>${esc(u.n)}</span>${u.s ? `<button class="b s" data-a="fix" data-o="${esc(u.n)}" data-n="${esc(u.s)}">Replace with ${esc(u.s)}</button>` : ''}</div>`
          )
          .join('')}${d.unknown.length > 12 ? `<div>and ${d.unknown.length - 12} more</div>` : ''}`
      : '')
  );
}
const lernInfo2 = d => {
  const r = pruef(d),
    n = r.v + r.h.length + r.t.length;
  return n ? `<div>${r.v} of ${n} different cards run fully automatically.</div>` : '';
};
const impOk = () => U.imp.d.n >= 40;
function impDlg() {
  const m = U.imp;
  if (!m) return '';
  const info = impInfo();
  return `<div class="dlg" role="dialog" aria-modal="true" aria-label="Paste decklist"><div class="in imp"><h2>${m.id ? 'Edit decklist' : 'Paste decklist'} (${+m.j ? 'Opponent ' + m.j : 'your deck'})</h2>
  <div class="cols"><label>List, one card per line<textarea id="impt" data-c="impt" spellcheck="false" placeholder="Commander&#10;1 Shilgengar, Sire of Famine&#10;&#10;Deck&#10;1 Sol Ring&#10;1 Reanimate&#10;18 Swamp&#10;…${ON.avail ? '&#10;&#10;or a link to a deck on Archidekt or Moxfield' : ''}">${esc(m.t)}</textarea></label>
  <div class="side"><label>Name<input id="impn" data-c="impn" value="${esc(m.n)}" placeholder="Leave empty: commander’s name"></label><label>Or load a text file<input type="file" id="impf" data-c="impf" accept=".txt,.dec,.dek,.cod,.dck,.csv,.json,.mwdeck,text/plain,application/json"></label><div id="impi">${info}</div></div></div>
  <div class="row"><button class="b p" id="impok" data-a="impok"${impOk() ? '' : ' disabled'}>Save and use</button><button class="b" data-a="impx">Cancel</button><span class="dim s">English card names, at least 40 cards. Cards the game doesn’t know yet are looked up automatically. The list stays saved in this browser.</span></div></div></div>`;
}
const impUpd = () => {
  const I = impInfo();
  if (U.imp.d.unknown.length) learnNew(U.imp.d.unknown.map(u => u.n));
  $('#impi').innerHTML = I;
  $('#impok').disabled = !impOk();
};
function setup() {
  const sel = (id, l, o) =>
    `<label>${l}<select id="${id}" data-c="opt">${o.map(([v, t]) => `<option value="${v}"${S[id] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  learnNew(S.seats.filter(Boolean).flatMap(k => getDeck(k).unknown.map(u => u.n)));
  want(
    S.seats
      .filter(Boolean)
      .map(k => getDeck(k).cmd[0])
      .filter(Boolean)
  );
  const ok = S.seats[0] && getDeck(S.seats[0]).n >= 40 && S.seats.slice(1).some(k => k && getDeck(k).n >= 40);
  app.innerHTML = `<div class="setup">${MENU.top()}
  ${PLUS.bar()}${onTabs()}${
    ON.tab === 'online'
      ? onPage()
      : `<div class="seats">${[0, 1, 2, 3].map(seat).join('')}</div>
  <div class="opts">${sel('lvl', 'Opponents play', [
    ['0', 'Relaxed, simple turns'],
    ['1', 'Normal, thinks ahead'],
    ['2', 'Ruthless, looks for the best play']
  ])}${sel('stop', 'Stop', [
    ['smart', 'When it affects me'],
    ['all', 'On every spell']
  ])}${sel('start', 'Who starts', [
    ['rnd', 'Random'],
    ['me', 'Me']
  ])}${sel('mull', 'Mulligans', [
    ['cmd', 'Commander rule (only the first is free)'],
    ['free', 'Always free, for everyone']
  ])}${sel('tempo', 'Advance effects', TEMPO)}</div>
  ${TABLE.viewPick()}<div class="row startbar"><button class="b p" data-a="start"${ok ? '' : ' disabled'}>Start game</button>${(g => (g ? `<button class="b" data-a="resume" title="Saved automatically">Continue last game${g.G?.turns ? ` (turn ${g.G.turns})` : ''}</button>` : ''))(LS.get('game3'))}</div>`
  }
  <p id="qs" class="dim" aria-live="polite">${qText()}</p><footer class="foot">Decks can be imported from files of Cockatrice, Moxfield, Archidekt, Arena, MTGO, Forge and XMage, pasted as text, or dropped anywhere on this page. More in <button class="lk" data-a="mSet">Settings</button>.<br><b class="ver">/*VERSION*/</b></footer></div>${impDlg()}${chkDlg()}${PLUS.dlg()}`;
  PLUS.edWire();
  if (ON.avail && ON.tab === 'online') onDeckSync();
}
